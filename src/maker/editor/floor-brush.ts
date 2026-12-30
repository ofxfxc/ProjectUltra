/** @file 地面画笔。拖动预览只复制正在画的那一层，完成后交给历史记录一次校验。 */
import { gardenId, gardenKind, gardenSize, gardenSolids, type GardenTile } from '../../kit/index.ts'
import {
  cols,
  rows,
  sheet,
  size,
  underFoot,
  composite,
  type Sheet,
  type Plate,
  type Ground,
  type PatchKey,
} from '../project/ground.ts'
import { channels, type Channel } from '../project/signals.ts'
import { FloorCamera } from './floor-camera.ts'
import type { Placement } from '../project/placement.ts'

export const tools = ['paint', 'box', 'flood', 'sample', 'erase', 'block', 'plate', 'lift'] as const
export type Tool = (typeof tools)[number]

/** @brief 可以叠看较低优先级的信号。所画层保持最上，避免预览遮住正在落下的笔画。 */
export function visibleLayers(layer: Sheet, lower?: ReadonlySet<Channel>) {
  const active = new Set<PatchKey>()
  if (lower && layer !== 'base')
    for (const channel of channels) {
      if (layer === channel) break
      if (lower.has(channel)) active.add(channel)
    }
  if (layer === 'quiet' || layer === 'safe') active.add('done')
  if (layer !== 'base') active.add(layer)
  return active
}

export function usualWall(tile: GardenTile) {
  return tile === 'pool' || tile === 'deep' || tile === 'wall' || tile === 'hedge' || tile === 'rail'
}

/** @brief 编辑状态永不进入导出文件。踏板是独立触发器，可以放在任意材质上。 */
export class FloorBrush {
  readonly camera = new FloorCamera()
  editing = false
  layer: Sheet = 'base'
  readonly lower = new Set<Channel>()
  get active() {
    return visibleLayers(this.layer, this.lower)
  }
  tool: Tool = 'paint'
  tile: GardenTile = 'wood'
  solid = false
  plate: Omit<Plate, 'cell'> = { channel: 'A', write: 'toggle', edge: 'enter' }
  cursor = 13 * cols + 12
  grid = true
  zones = false
  actors = true
  routes = false
  stroke?: FloorStroke

  choose(tile: GardenTile, solid = usualWall(tile)) {
    this.tile = tile
    this.solid = solid
    if (this.tool !== 'box' && this.tool !== 'flood') this.tool = 'paint'
  }

  sample(g: Ground, cell: number) {
    const id = composite(g, cell, this.active)
    this.choose(gardenKind(id)!, gardenSolids.includes(id))
    const p = g.plates.find((p) => p.cell === cell)
    if (p) this.plate = { channel: p.channel, write: p.write, edge: p.edge }
  }
}

/** @brief 屏幕或方向键落在地图外时把选区限制在边缘，避免换行串到另一侧。 */
export function cursorAt(x: number, y: number) {
  const col = Math.max(0, Math.min(cols - 1, Math.floor(x / gardenSize)))
  const row = Math.max(0, Math.min(rows - 1, Math.floor(y / gardenSize)))
  return row * cols + col
}

function region(from: number, to: number, box: boolean, paint: (cell: number) => void) {
  const x = from % cols,
    y = Math.floor(from / cols),
    u = to % cols,
    v = Math.floor(to / cols)
  if (box) {
    for (let row = Math.min(y, v); row <= Math.max(y, v); row++)
      for (let col = Math.min(x, u); col <= Math.max(x, u); col++) paint(row * cols + col)
    return
  }
  // 不依赖触摸采样率，隔多个格子才收到事件也能连成一笔。
  const steps = Math.max(1, Math.abs(u - x), Math.abs(v - y))
  for (let i = 0; i <= steps; i++)
    paint(Math.round(y + ((v - y) * i) / steps) * cols + Math.round(x + ((u - x) * i) / steps))
}

function flood(from: number, matches: (i: number) => boolean, paint: (i: number) => void) {
  const visited = new Uint8Array(size)
  const stack = [from]
  while (stack.length) {
    const cell = stack.pop()!
    if (visited[cell]) continue
    visited[cell] = 1
    if (!matches(cell)) continue
    paint(cell)
    if (cell % cols) stack.push(cell - 1)
    if (cell % cols !== cols - 1) stack.push(cell + 1)
    if (cell >= cols) stack.push(cell - cols)
    if (cell < size - cols) stack.push(cell + cols)
  }
}

/** @brief 单次笔画。越过受保护的脚底会跳过那几格，仍保留本笔其余修改。 */
export class FloorStroke {
  readonly preview: Ground
  readonly source: Placement
  readonly skipped = new Set<number>()
  private readonly values: number[]
  private readonly original: number[]
  private readonly brush: Readonly<Pick<FloorBrush, 'layer' | 'tool' | 'tile' | 'solid' | 'plate'>>
  private readonly start: number
  private readonly active: ReadonlySet<PatchKey>
  private last: number

  constructor(map: Placement, brush: FloorBrush, cell: number) {
    const source = map.ground
    if (!source || !validCell(cell) || brush.tool === 'sample') throw new RangeError('floor.stroke')
    this.start = this.last = cell
    this.source = map
    const { layer, tool, tile, solid, plate } = brush
    this.brush = { layer, tool, tile, solid, plate: { ...plate } }
    this.active = brush.active
    this.original = sheet(source, layer) ?? Array<number>(size).fill(0)
    this.values = this.original.slice()
    const g = (this.preview = { ...source, layers: { ...source.layers }, plates: source.plates.slice() })
    if (layer === 'base') g.base = this.values
    else if (tool !== 'plate' && tool !== 'lift') g.layers[layer] = this.values
    if (tool === 'flood') {
      const reference = this.see(cell)
      flood(
        cell,
        (i) => this.original[i] === this.original[cell] && this.see(i) === reference,
        (i) => this.put(i),
      )
    } else this.put(cell)
  }
  private see(cell: number) {
    return composite(this.source.ground!, cell, this.active)
  }
  private put(cell: number) {
    const { tool, tile, solid, layer, plate } = this.brush
    if (tool === 'plate' || tool === 'lift') {
      const list = this.preview.plates
      const i = list.findIndex((p) => p.cell === cell)
      if (i !== -1) list.splice(i, 1)
      if (tool === 'plate') list.push({ cell, ...plate })
      return
    }
    if (tool === 'erase') {
      this.values[cell] = layer === 'base' ? gardenId('slate') : 0
      return
    }
    if (
      solid &&
      (underFoot(cell, this.source.spawn) ||
        (this.source.guide !== false && underFoot(cell, this.source.post)))
    ) {
      this.skipped.add(cell)
      return
    }
    const kind = tool === 'block' ? gardenKind(this.see(cell))! : tile
    this.values[cell] = gardenId(kind, solid)
  }
  move(cell: number) {
    const tool = this.brush.tool
    if (this.last === cell || !validCell(cell) || tool === 'flood' || tool === 'plate') return
    const box = tool === 'box'
    if (box) {
      this.skipped.clear()
      for (let i = 0; i < size; i++) this.values[i] = this.original[i]
    }
    region(box ? this.start : this.last, cell, box, (i) => this.put(i))
    this.last = cell
  }
}

function validCell(i: number) {
  return Number.isInteger(i) && i >= 0 && i < size
}
