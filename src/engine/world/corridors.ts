/** @file 把矩形地形切成连续的可行走区间。列边界独立保留，正好贴边通过的路不会被采样抹掉。 */
import type { Point } from './model.ts'

export type Extent = { l: number; t: number; r: number; b: number }
export interface Corner extends Point {
  /** @brief 指向墙内的横、纵方向。只有障碍凸角可能成为最短路拐点。 */
  sx: number
  sy: number
  index: number
}
export type Band = { low: number; high: number; parent?: Band }
export interface Column {
  x: number
  start: Extent[]
  end: Extent[]
  at: Band[]
  right: Band[]
  corners: Corner[]
}

function root(b: Band) {
  let top = b
  while (top.parent) top = top.parent
  while (b.parent && b.parent !== top) {
    const last = b.parent
    b.parent = top
    b = last
  }
  return top
}

function find(bands: Band[], y: number) {
  let a = 0,
    b = bands.length
  while (a < b) {
    const k = (a + b) >>> 1
    if (bands[k].high < y) a = k + 1
    else b = k
  }
  const span = bands[a]
  return span && span.low <= y ? span : undefined
}

// 两侧任意有交集的封闭区间连在一起，包括只共享一个可通行端点的情形。
function join(a: Band[], b: Band[]) {
  let i = 0,
    j = 0
  while (i < a.length && j < b.length) {
    const p = a[i],
      q = b[j]
    if (p.low <= q.high && q.low <= p.high) {
      const u = root(p),
        v = root(q)
      if (u !== v) u.parent = v
    }
    if (p.high < q.high) i++
    else j++
  }
}

function gaps(active: Set<Extent>, bounds: Extent): Band[] {
  const result: Band[] = []
  let top = bounds.t
  for (const r of [...active].sort((a, b) => a.t - b.t)) {
    if (r.b <= top) continue
    if (r.t > bounds.b) break
    if (r.t >= top) result.push({ low: top, high: r.t })
    top = r.b
  }
  if (top <= bounds.b) result.push({ low: top, high: bounds.b })
  return result
}

/** @internal 先处理右缘，再处理左缘。墙的开区间内部阻挡，外边界可贴行。 */
export function divide(bounds: Extent, walls: Extent[]) {
  const table = new Map<number, Column>(),
    active = new Set<Extent>()
  const at = (x: number) => {
    if (!table.has(x)) table.set(x, { x, start: [], end: [], at: [], right: [], corners: [] })
    return table.get(x)!
  }
  at(bounds.l)
  at(bounds.r)
  for (const w of walls) {
    if (w.l < bounds.l) active.add(w)
    else at(w.l).start.push(w)
    if (w.r <= bounds.r) at(w.r).end.push(w)
  }
  const columns = [...table.values()].sort((a, b) => a.x - b.x)
  const corners: Corner[] = []
  let previous: Band[] = []
  let work = 0
  for (const col of columns) {
    for (const w of col.end) active.delete(w)
    // 大批错列、超长条形障碍可能导致二次空间开销。交给稀疏路径，保持线性存储。
    work += 2 * active.size + col.start.length + 2
    if (work > 500_000) return
    col.at = col.end.length || col.x === bounds.l ? gaps(active, bounds) : previous
    if (col.at !== previous) join(previous, col.at)
    for (const sx of [1, -1]) {
      for (const w of sx === 1 ? col.start : col.end)
        for (const sy of [1, -1]) {
          const y = sy === 1 ? w.t : w.b
          if (!find(col.at, y)) continue
          const q = { x: col.x, y, sx, sy, index: corners.length }
          col.corners.push(q)
          corners.push(q)
        }
    }
    col.corners.sort((a, b) => a.y - b.y)
    for (const w of col.start) active.add(w)
    if (col.x < bounds.r) {
      col.right = col.start.length ? gaps(active, bounds) : col.at
      if (col.right !== col.at) join(col.at, col.right)
    }
    previous = col.right
  }
  return new Corridors(columns, corners)
}

/** @internal 同一快照上的任意两点可借助区间连通分量判断可达性。 */
export class Corridors {
  readonly columns: Column[]
  readonly corners: Corner[]
  constructor(columns: Column[], corners: Corner[]) {
    this.columns = columns
    this.corners = corners
  }
  /** @brief x 右侧第一条分割线，包含重合的分割线。 */
  locate(x: number) {
    let lo = 0,
      hi = this.columns.length
    while (lo < hi) {
      const k = (lo + hi) >>> 1
      if (this.columns[k].x < x) lo = k + 1
      else hi = k
    }
    return lo
  }
  band(p: Point, index = this.locate(p.x)) {
    const c = this.columns[index]
    if (!c) return
    return find(c.x === p.x ? c.at : (this.columns[index - 1]?.right ?? []), p.y)
  }
  connected(a: Point, b: Point) {
    const p = this.band(a),
      q = this.band(b)
    return !!p && !!q && root(p) === root(q)
  }
}
