/** @file 单个逻辑图层。原图只读，差异按格存储，碰撞只重建发生变化的行。 */
import type { Gate, Point, Rect } from '../world/model.ts'

/** @brief 格子尺寸按世界像素表示。data 为含翻转标志的无符号 32 位行主序数组，省略时铺满 0。 */
export interface TilePlane extends Gate {
  id: string
  cols: number
  rows: number
  tileWidth: number
  tileHeight: number
  x?: number
  y?: number
  data?: readonly number[]
  /** @brief 阻挡移动和视线的图块编号，忽略 Tiled 的四个高位标志。条件只控制阻挡。 */
  solid?: readonly number[]
}

/** @brief 列和行从零起算。value 保留翻转位，gid 是不带标志的编号。 */
export interface TileCell {
  layer: string
  col: number
  row: number
  value: number
  gid: number
}

/** @brief 将单格设为空地用 0，省略 value 还原该格原图。 */
export interface TileEdit {
  layer: string
  col: number
  row: number
  value?: number
}

/** @brief 存档只记录与该房间原图不同的格子。 */
export interface TileDelta extends Required<TileEdit> {
  room: string
}

const mask = 0x0fff_ffff
const natural = (v: number) => Number.isSafeInteger(v) && v > 0
const valid = (v: number) => Number.isSafeInteger(v) && v >= 0 && v <= 0xffff_ffff

/** @internal 缓存横向连续的墙，避免大面积填充产生逐格碰撞开销。 */
export class Surface {
  readonly plane: TilePlane
  private readonly blocks: Set<number>
  readonly edits = new Map<number, number>()
  private readonly spans = new Map<number, Rect[]>()
  private readonly dirty = new Set<number>()
  private readonly sparse = new Map<number, Set<number>>()
  private order: number[] = []
  constructor(plane: TilePlane) {
    const { id, cols, rows, tileWidth, tileHeight, x = 0, y = 0, data, solid = [] } = plane
    if (
      typeof id !== 'string' ||
      !id.length ||
      id.length > 256 ||
      ![cols, rows, tileWidth, tileHeight].every(natural) ||
      !Number.isSafeInteger(cols * rows) ||
      !Number.isSafeInteger(cols * tileWidth) ||
      !Number.isSafeInteger(rows * tileHeight) ||
      ![x, y].every(Number.isFinite) ||
      !Array.isArray(solid) ||
      solid.some((n) => !natural(n) || n > mask)
    )
      throw RangeError('格子图层规格无效 ' + id)
    if (data !== undefined) {
      if (!Array.isArray(data) || data.length !== cols * rows) throw RangeError('图层数据长度无效 ' + id)
      for (const v of data) if (!valid(v)) throw RangeError('图块编号无效 ' + id)
    }
    this.plane = plane
    this.blocks = new Set(solid)
    if (data && this.blocks.size) for (let row = 0; row < rows; row++) this.dirty.add(row)
  }

  key(col: number, row: number) {
    const { cols, rows } = this.plane
    return Number.isInteger(col) &&
      Number.isInteger(row) &&
      col >= 0 &&
      row >= 0 &&
      col < cols &&
      row < rows
      ? row * cols + col
      : undefined
  }
  index(point: Point) {
    const { x = 0, y = 0, tileWidth, tileHeight } = this.plane
    return this.key(Math.floor((point.x - x) / tileWidth), Math.floor((point.y - y) / tileHeight))
  }
  read(key: number) {
    return this.edits.get(key) ?? this.plane.data?.[key] ?? 0
  }
  cell(key: number): TileCell {
    const { id: layer, cols } = this.plane
    const value = this.read(key)
    return { layer, col: key % cols, row: Math.floor(key / cols), value, gid: value & mask }
  }
  checked(col: number, row: number, value: number | undefined) {
    const key = this.key(col, row)
    if (key === undefined || (value !== undefined && !valid(value)))
      throw RangeError('格子坐标或编号无效 ' + this.plane.id)
    return { key, value: value ?? this.plane.data?.[key] ?? 0 }
  }
  set(key: number, value: number) {
    if ((this.plane.data?.[key] ?? 0) === value) this.edits.delete(key)
    else this.edits.set(key, value)
    if (!this.blocks.size) return
    const row = Math.floor(key / this.plane.cols)
    if (!this.plane.data) {
      let cells = this.sparse.get(row)
      if (this.blocks.has(value & mask)) {
        if (!cells) this.sparse.set(row, (cells = new Set()))
        cells.add(key % this.plane.cols)
      } else if (cells) {
        cells.delete(key % this.plane.cols)
        if (!cells.size) this.sparse.delete(row)
      }
    }
    this.dirty.add(row)
  }
  append(solids: Rect[], occupied: (r: Rect) => boolean) {
    if (!this.blocks.size) return
    const { x = 0, y = 0, cols, tileWidth: w, tileHeight: h } = this.plane
    for (const row of this.dirty) {
      const runs: Rect[] = []
      let start = -1
      if (!this.plane.data) {
        for (const col of [...(this.sparse.get(row) ?? [])].sort((a, b) => a - b)) {
          const last = runs.at(-1)
          if (last && last.x + last.w === x + col * w) last.w += w
          else runs.push({ x: x + col * w, y: y + row * h, w, h })
        }
      } else
        for (let col = 0; col <= cols; col++) {
          if (col < cols && this.blocks.has(this.read(row * cols + col) & mask)) {
            if (start < 0) start = col
          } else if (start >= 0) {
            runs.push({ x: x + start * w, y: y + row * h, w: (col - start) * w, h })
            start = -1
          }
        }
      if (runs.length) this.spans.set(row, runs)
      else this.spans.delete(row)
    }
    if (this.dirty.size) this.order = [...this.spans.keys()].sort((a, b) => a - b)
    this.dirty.clear()
    for (const row of this.order)
      for (const span of this.spans.get(row)!) appendOpen(span, w, solids, occupied)
  }
}

// 对有占用的区段二分，保留未占用部分的合并效果。
function appendOpen(span: Rect, w: number, solids: Rect[], occupied: (r: Rect) => boolean) {
  if (!occupied(span)) solids.push(span)
  else if (span.w > w) {
    const half = Math.floor(span.w / w / 2) * w
    appendOpen({ ...span, w: half }, w, solids, occupied)
    appendOpen({ ...span, x: span.x + half, w: span.w - half }, w, solids, occupied)
  }
}
