/** @file 房间图层与批量修改。跨场景共用差异表，加载存档时整体替换。 */
import { Exclusive } from '../events/exclusive.ts'
import type { World } from '../world.ts'
import type { Point, Rect, Room } from '../world/model.ts'
import type { Progress } from '../world/progress.ts'
import { Surface, type TileCell, type TileEdit, type TileDelta } from './surface.ts'

/** @brief 房间格子接口。通过 world.tiles 操作当前房间或用 world.grid(id) 修改其他房间。 */
export interface TileBoard {
  readonly room: string
  /** @brief 每批实际变化只递增一次，读档后重新计数。 */
  readonly revision: number
  /** @brief 图层或格子不存在时返回 undefined。空格返回 0。 */
  get(layer: string, col: number, row: number): number | undefined
  /** @brief 从世界坐标求格子。每格包含左、上边界。 */
  at(layer: string, point: Point): TileCell | undefined
  /** @brief 返回格子对应的世界像素矩形。 */
  bounds(layer: string, col: number, row: number): Rect | undefined
  /** @brief 一次改多层。全批校验后提交，重复坐标、越界、被拦截或对应存档已过期时返回 false。 */
  paint(edits: readonly TileEdit[]): boolean
  /** @brief 按列、行和格数填满矩形。省略 value 表示恢复。 */
  fill(layer: string, area: Rect, value?: number): boolean
}

/** @brief 每批变化的原始值、当前值和格子位置。 */
export interface TileChange extends TileCell {
  previous: number
}

/** @brief 可修改的一批图块更新。 */
export interface TileRequest {
  world: World
  board: TileBoard
  edits: TileEdit[]
}

/** @brief 主角走过的格子。target 为图层名。 */
export interface TileCrossing {
  world: World
  board: TileBoard
  cell: TileCell
}

type Commit = { surface: Surface; key: number; value: number; previous: number }

/** @internal 不通过公开接口暴露可跳过事件的加载和碰撞方法。 */
export class Board implements TileBoard {
  readonly room: string
  private version = 0
  private readonly layers = new Map<string, Surface>()
  private readonly sources = new WeakMap<Rect, Surface>()
  private readonly world: World
  private readonly refresh: (board: Board) => void
  private readonly writing = new Exclusive()
  get revision() {
    return this.version
  }
  get active() {
    return this.layers.size > 0
  }
  constructor(world: World, room: Room, refresh: (board: Board) => void) {
    this.world = world
    this.room = room.id
    this.refresh = refresh
    for (const plane of room.tiles ?? []) {
      if (this.layers.has(plane.id)) throw Error('房间内重复的格子图层 ' + plane.id)
      this.layers.set(plane.id, new Surface(plane))
    }
  }
  get(layer: string, col: number, row: number) {
    const surface = this.layers.get(layer)
    const key = surface?.key(col, row)
    return key === undefined ? undefined : surface!.read(key)
  }
  bounds(layer: string, col: number, row: number) {
    const surface = this.layers.get(layer)
    if (!surface || surface.key(col, row) === undefined) return
    const { x = 0, y = 0, tileWidth: w, tileHeight: h } = surface.plane
    return { x: x + col * w, y: y + row * h, w, h }
  }
  at(layer: string, point: Point) {
    const surface = this.layers.get(layer)
    const key = surface?.index(point)
    return key === undefined ? undefined : surface!.cell(key)
  }

  fill(layer: string, area: Rect, value?: number) {
    const s = this.layers.get(layer)
    const { x, y, w, h } = area
    if (
      !s ||
      ![w, h].every((n) => Number.isSafeInteger(n) && n > 0) ||
      w * h > 1048576 ||
      s.key(x, y) === undefined ||
      s.key(x + w - 1, y + h - 1) === undefined
    )
      return this.fault(new RangeError('填充区域越界或一次超过 1048576 格'))
    const edits: TileEdit[] = []
    for (let row = y; row < y + h; row++)
      for (let col = x; col < x + w; col++) edits.push({ layer, col, row, value })
    return this.paint(edits)
  }
  private fault(error: unknown) {
    this.world.events.diagnostics.fault(
      'tiles',
      'tile:before',
      error,
      this.room,
      this.world.events.current,
    )
    return false
  }
  paint(edits: readonly TileEdit[]): boolean {
    const world = this.world
    if (world.grid(this.room) !== this) return false
    return this.writing.run(world.events, 'TileBoard.paint', false, () => {
      try {
        const request: TileRequest = { world, board: this, edits: edits.map((e) => ({ ...e })) }
        return (
          world.events.request(
            'tile:before',
            request,
            ({ edits: input, board }) => {
              if (board !== this || world.grid(this.room) !== this) return false
              const changes = this.prepare(input)
              if (!changes.length) return true
              for (const { surface, key, value } of changes) surface.set(key, value)
              this.version++
              this.refresh(this)
              world.events.emit(
                'tile:change',
                {
                  world,
                  board: this,
                  changes: changes.map(({ surface, key, previous }) => ({
                    ...surface.cell(key),
                    previous,
                  })),
                },
                this.room,
              )
              return true
            },
            this.room,
          ) ?? false
        )
      } catch (error) {
        return this.fault(error)
      }
    })
  }
  private prepare(edits: readonly TileEdit[], loading = false) {
    if (!Array.isArray(edits)) throw RangeError('需要格子变更列表')
    const seen = new Map<Surface, Set<number>>()
    const changes: Commit[] = []
    for (const item of edits) {
      const surface = this.layers.get(item.layer)
      if (!surface || (loading && item.value === undefined))
        throw RangeError('格子图层或编号无效 ' + item.layer)
      const { key, value } = surface.checked(item.col, item.row, item.value)
      let used = seen.get(surface)
      if (!used) seen.set(surface, (used = new Set()))
      if (used.has(key)) throw RangeError('同一批次重复修改格子 ' + item.layer)
      used.add(key)
      const previous = surface.read(key)
      if (previous !== value) changes.push({ surface, key, value, previous })
    }
    return changes
  }
  load(edits: TileDelta[]) {
    for (const { surface, key, value } of this.prepare(edits, true)) surface.set(key, value)
  }
  collect(result: TileDelta[]) {
    for (const layer of this.layers.values())
      for (const key of layer.edits.keys()) {
        const { layer: id, col, row, value } = layer.cell(key)
        result.push({ room: this.room, layer: id, col, row, value })
      }
  }
  append(solids: Rect[], progress: Progress, occupied: (r: Rect) => boolean) {
    for (const layer of this.layers.values()) {
      if (!layer.plane.solid?.length || !progress.allows(layer.plane)) continue
      const index = solids.length
      layer.append(solids, occupied)
      for (let i = index; i < solids.length; i++) this.sources.set(solids[i], layer)
    }
  }
  /** @internal 从合并后的横向碰撞条定位脚底最近的单格，含因占用而分裂的区间。 */
  blocker(rect: Rect, at: Point) {
    const surface = this.sources.get(rect)
    if (!surface) return
    const point = {
      x: Math.min(rect.x + rect.w - 0.5, Math.max(rect.x, at.x)),
      y: rect.y + rect.h * 0.5,
    }
    const key = surface.index(point)
    return key === undefined ? undefined : surface.cell(key)
  }
  cross(from: Point, to: Point, interrupted: () => boolean) {
    const world = this.world
    for (const [id, surface] of this.layers) {
      const a = surface.index(from),
        b = surface.index(to)
      if (a === b) continue
      if (a !== undefined)
        world.events.emit('tile:leave', { world, board: this, cell: surface.cell(a) }, id)
      if (interrupted()) return
      if (b !== undefined)
        world.events.emit('tile:enter', { world, board: this, cell: surface.cell(b) }, id)
      if (interrupted()) return
    }
  }
}

export function buildBoards(
  world: World,
  rooms: ReadonlyMap<string, Room>,
  refresh: (board: Board) => void,
  edits: TileDelta[] = [],
) {
  if (!Array.isArray(edits)) throw RangeError('存档格子数据无效')
  const groups = new Map<string, TileDelta[]>()
  for (const edit of edits) {
    if (!rooms.has(edit.room)) throw RangeError('未知房间 ' + edit.room)
    let list = groups.get(edit.room)
    if (!list) groups.set(edit.room, (list = []))
    list.push(edit)
  }
  const boards = new Map<string, Board>()
  for (const [id, room] of rooms) {
    const board = new Board(world, room, refresh)
    const group = groups.get(id)
    if (group) board.load(group)
    boards.set(id, board)
  }
  return boards
}
