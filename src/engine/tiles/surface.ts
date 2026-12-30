/** @file 单个逻辑图层。原图只读，差异按格存储，碰撞只重建发生变化的行。 */
import { TileChunks } from './chunks.ts'
import type { Gate, Point, Rect } from '../world/model.ts'

/** @brief 格子尺寸按世界像素表示。data 为含翻转标志的无符号 32 位行主序数组，省略时铺满 0。 */
export interface TilePlane extends Gate {
  id: string
  cols: number
  rows: number
  tileWidth: number
  tileHeight: number
  /** @brief 原地图 (0, 0) 格子左上角的世界像素坐标。分块地图的最小格号可以是负数。 */
  x?: number
  y?: number
  data?: readonly number[]
  /** @brief 与 data 互斥。cols、rows 对应 bounds.w、bounds.h，保留原图有符号格号。 */
  chunks?: TileChunks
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
  private readonly firstCol: number
  private readonly firstRow: number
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
    const { chunks } = plane
    if (
      chunks !== undefined &&
      (!(chunks instanceof TileChunks) ||
        data !== undefined ||
        chunks.bounds.w !== cols ||
        chunks.bounds.h !== rows ||
        !Number.isSafeInteger(chunks.bounds.x * tileWidth) ||
        !Number.isSafeInteger(chunks.bounds.y * tileHeight) ||
        !Number.isSafeInteger((chunks.bounds.x + cols) * tileWidth) ||
        !Number.isSafeInteger((chunks.bounds.y + rows) * tileHeight))
    )
      throw RangeError('分块图层范围或数据源冲突 ' + id)
    this.firstCol = chunks?.bounds.x ?? 0
    this.firstRow = chunks?.bounds.y ?? 0
    if (data !== undefined) {
      if (!Array.isArray(data) || data.length !== cols * rows) throw RangeError('图层数据长度无效 ' + id)
      for (const v of data) if (!valid(v)) throw RangeError('图块编号无效 ' + id)
    }
    this.plane = plane
    this.blocks = new Set(solid)
    if (data && this.blocks.size) for (let row = 0; row < rows; row++) this.dirty.add(row)
    if (chunks && this.blocks.size)
      chunks.each((col, row, value) => {
        if (this.blocks.has(value & mask)) this.mark(this.key(col, row)!, value)
      })
  }

  key(col: number, row: number) {
    const { cols, rows } = this.plane
    if (!Number.isSafeInteger(col) || !Number.isSafeInteger(row)) return
    const x = col - this.firstCol,
      y = row - this.firstRow
    if (x >= 0 && x < cols && y >= 0 && y < rows) return y * cols + x
  }
  index(point: Point) {
    const { x = 0, y = 0, tileWidth, tileHeight } = this.plane
    return this.key(Math.floor((point.x - x) / tileWidth), Math.floor((point.y - y) / tileHeight))
  }
  private original(key: number) {
    const { data, chunks, cols } = this.plane
    return (
      data?.[key] ??
      chunks?.get(this.firstCol + (key % cols), this.firstRow + Math.floor(key / cols)) ??
      0
    )
  }
  read(key: number) {
    return this.edits.get(key) ?? this.original(key)
  }
  cell(key: number): TileCell {
    const { id: layer, cols } = this.plane
    const value = this.read(key)
    return {
      layer,
      col: this.firstCol + (key % cols),
      row: this.firstRow + Math.floor(key / cols),
      value,
      gid: value & mask,
    }
  }
  checked(col: number, row: number, value: number | undefined) {
    const key = this.key(col, row)
    if (key === undefined || (value !== undefined && !valid(value)))
      throw RangeError('格子坐标或编号无效 ' + this.plane.id)
    return { key, value: value ?? this.original(key) }
  }
  set(key: number, value: number) {
    if (this.original(key) === value) this.edits.delete(key)
    else this.edits.set(key, value)
    if (this.blocks.size) this.mark(key, value)
  }
  private mark(key: number, value: number) {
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
    const { cols, tileWidth: w, tileHeight: h } = this.plane
    const x = (this.plane.x ?? 0) + this.firstCol * w,
      y = (this.plane.y ?? 0) + this.firstRow * h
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
