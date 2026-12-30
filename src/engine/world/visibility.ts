/** @file 墙角可视图。由左右两侧的通道逐段裁剪直线斜率，一次扫描得到所有候选下一跳。 */
import type { Point } from './model.ts'
import { divide, type Corner, type Corridors, type Extent } from './corridors.ts'

/** @brief 开矩形与线段的分离轴测试。沿边行走和仅擦到一个角均可通过。 */
export function unobstructed(walls: Extent[], a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const minX = dx < 0 ? b.x : a.x,
    maxX = dx < 0 ? a.x : b.x
  const minY = dy < 0 ? b.y : a.y,
    maxY = dy < 0 ? a.y : b.y
  const kx = dx < 0 ? -dy : dy,
    ky = Math.abs(dx)
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i]
    if (w.l >= maxX || w.r <= minX || w.t >= maxY || w.b <= minY) continue
    if (!kx && !ky) return false
    // 第三个分离轴垂直于线段。先减去段起点，避免大地图平移引入大数相消。
    const l = kx >= 0 ? w.l : w.r,
      r = kx >= 0 ? w.r : w.l
    if ((l - a.x) * kx >= (w.b - a.y) * ky || (r - a.x) * kx <= (w.t - a.y) * ky) continue
    return false
  }
  return true
}

/**
 * @brief 从起点向一侧扫过分割线。射线在区间左右两端都能通过，即可穿过整个竖条。
 * @details 用绝对水平距离作分母；横向及垂直的贴边射线都不取屏幕网格近似。
 */
function scan(
  map: Corridors,
  p: Point,
  k: number,
  dir: number,
  result: Corner[],
  angles: number[],
  out: number[],
) {
  let count = 2,
    near = 0
  angles[0] = -Infinity
  angles[1] = Infinity
  const a = map.columns,
    y = p.y
  for (; k >= 0 && k < a.length; k += dir) {
    const c = a[k],
      far = (c.x - p.x) * dir
    const spans = dir === 1 ? a[k - 1].right : c.right
    let size = 0
    let j = 0
    for (const g of spans) {
      const low = g.low - y,
        high = g.high - y
      if (!near && (low > 0 || high < 0)) continue
      const l = low / (low > 0 ? near : far),
        h = high / (high < 0 ? near : far)
      if (l > h) continue
      while (j < count && angles[j + 1] < l) j += 2
      if (j >= count) break
      for (let m = j; m < count && angles[m] <= h; m += 2) {
        out[size++] = Math.max(l, angles[m])
        out[size++] = Math.min(h, angles[m + 1])
      }
    }
    if (!size) break
    j = 0
    for (const q of c.corners) {
      const v = (q.y - y) / far
      while (j < size && out[j + 1] < v) j += 2
      if (j === size) break
      if (v >= out[j] && (dir * q.sx < 0 ? v * q.sy >= 0 : v * q.sy < 0)) result.push(q)
    }
    const tmp = angles
    angles = out
    out = tmp
    count = size
    near = far
  }
}

/** @brief 极端错列地图的低内存退路。只保留实际可站立的障碍角。 */
function sparse(walls: Extent[], bounds: Extent) {
  const corners: Corner[] = []
  for (const r of walls)
    for (const sx of [1, -1])
      for (const sy of [1, -1]) {
        const q = { x: sx === 1 ? r.l : r.r, y: sy === 1 ? r.t : r.b, sx, sy, index: corners.length }
        if (q.x < bounds.l || q.x > bounds.r || q.y < bounds.t || q.y > bounds.b) continue
        if (unobstructed(walls, q, q)) corners.push(q)
      }
  return corners
}

/** @internal 可见边按需建立。动态起点和目标不进入缓存，累计至多保留 131072 条邻接。 */
export class Visibility {
  readonly map?: Corridors
  readonly corners: Corner[]
  private readonly walls: Extent[]
  private readonly cache = new Map<number, Corner[]>()
  // 各次扫掠只读已写入的区间。只复用两个数值缓冲区，临时起点不会滞留。
  private readonly angles: number[] = []
  private readonly clipped: number[] = []
  private space = 131072

  constructor(bounds: Extent, walls: Extent[]) {
    this.walls = walls
    this.map = divide(bounds, walls)
    this.corners = this.map?.corners ?? sparse(walls, bounds)
  }

  links(origin: Point, index: number) {
    const known = this.cache.get(index)
    if (known) return known
    const map = this.map,
      results: Corner[] = []
    if (map) {
      const at = map.locate(origin.x)
      const col = map.columns[at]
      const aligned = col.x === origin.x
      if (aligned) {
        const passage = map.band(origin, at)
        if (passage)
          for (const q of col.corners)
            if (q.y >= passage.low && q.y <= passage.high && (origin.y - q.y) * q.sy > 0) results.push(q)
      }
      scan(map, origin, at - 1, -1, results, this.angles, this.clipped)
      scan(map, origin, aligned ? at + 1 : at, 1, results, this.angles, this.clipped)
    } else {
      for (const q of this.corners) {
        const u = (origin.x - q.x) * q.sx,
          v = (origin.y - q.y) * q.sy
        if (((u > 0 && v <= 0) || (u <= 0 && v > 0)) && unobstructed(this.walls, origin, q))
          results.push(q)
      }
    }
    if (index < this.corners.length && results.length <= this.space) {
      this.space -= results.length
      this.cache.set(index, results)
    }
    return results
  }
}
