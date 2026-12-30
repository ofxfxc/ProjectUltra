/** @file 短篇地图的可选地面数据。纯数据读写，不持有浏览器或游戏对象。 */
import type { Point } from '../../engine/index.ts'
import { gardenId, gardenKind, gardenSolids, gardenSize } from '../../kit/index.ts'
import { integer, object, pick, valid } from './schema.ts'
import { channels, writes, type Channel, type Write } from './signals.ts'

export const cols = 768 / gardenSize,
  rows = 432 / gardenSize,
  size = cols * rows
export const groundLayer = 'ground'
export const patchKeys = [...channels, 'done', 'safe', 'quiet'] as const
export type PatchKey = (typeof patchKeys)[number]
export type Sheet = 'base' | PatchKey
export const edges = ['enter', 'leave'] as const

/** @brief 触发发生在进入或离开时，原地重绘或恢复存档不会重触发。 */
export interface Plate {
  cell: number
  edge: (typeof edges)[number]
  channel: Channel
  write: Write
}

/** @brief 每层按从左到右、从上到下排序。覆盖层中的 0 表示继承较低层。 */
export interface Ground {
  base: number[]
  layers: Partial<Record<PatchKey, number[]>>
  plates: Plate[]
}

/** @brief 用与引擎相同的格子边界把脚底坐标换算成格号。 */
export function cellAt(p: Point) {
  const col = Math.floor(p.x / gardenSize),
    row = Math.floor(p.y / gardenSize)
  return col >= 0 && row >= 0 && col < cols && row < rows ? row * cols + col : -1
}

/** @brief 从空白石地开始。每份新图的数据独立，不共享编辑。 */
export function blankGround(): Ground {
  return { base: Array<number>(size).fill(gardenId('slate')), layers: {}, plates: [] }
}

export function sheet(ground: Ground, key: Sheet) {
  return key === 'base' ? ground.base : ground.layers[key]
}

/** @brief 按当前生效条件合成单格，供编辑器预览和可达性检查。 */
export function composite(ground: Ground, cell: number, active: ReadonlySet<PatchKey>) {
  let value = ground.base[cell]
  for (const key of patchKeys) {
    if (active.has(key)) value = ground.layers[key]?.[cell] || value
  }
  return value
}

/** @brief 角色脚底占 14 × 6。画墙时不允许嵌入出发点或向导。 */
export function underFoot(cell: number, p: Point) {
  const x = (cell % cols) * gardenSize,
    y = Math.floor(cell / cols) * gardenSize
  return p.x > x - 7 && p.x < x + gardenSize + 7 && p.y > y - 3 && p.y < y + gardenSize + 3
}

/** @brief 保持出发点和向导在原地时改图，或在已有地图上挪动两人。 */
export function openFoot(ground: Ground, p: Point) {
  for (let row = Math.floor((p.y - 3) / gardenSize); row <= Math.floor((p.y + 3) / gardenSize); row++)
    for (
      let col = Math.floor((p.x - 7) / gardenSize);
      col <= Math.floor((p.x + 7) / gardenSize);
      col++
    ) {
      if (col < 0 || col >= cols || row < 0 || row >= rows) continue
      const i = row * cols + col
      if (!underFoot(i, p)) continue
      if (
        gardenSolids.includes(ground.base[i]) ||
        patchKeys.some((k) => gardenSolids.includes(ground.layers[k]?.[i] ?? 0))
      )
        return false
    }
  return true
}

function readGrid(value: unknown, name: string, nullable: boolean) {
  valid(Array.isArray(value) && value.length === size, name)
  return Array.from(value, (v, i) => {
    valid(
      (nullable && v === 0) || (typeof v === 'number' && v < 0x10000000 && gardenKind(v) !== undefined),
      name + '.' + i,
    )
    return v as number
  })
}

export function readGround(value: unknown): Ground {
  const g = object(value, 'ground')
  const base = readGrid(g.base, 'ground.base', false)
  const source = object(g.layers, 'ground.layers')
  const layers: Ground['layers'] = {}
  for (const key of Object.keys(source)) pick(patchKeys, key, 'ground.layers')
  for (const key of patchKeys) {
    if (source[key] === undefined) continue
    const grid = readGrid(source[key], 'ground.' + key, true)
    if (grid.some(Boolean)) layers[key] = grid
  }
  valid(Array.isArray(g.plates) && g.plates.length <= size, 'ground.plates')
  const used = new Set<number>()
  const plates = Array.from(g.plates, (v, i): Plate => {
    const label = 'ground.plates.' + i
    const p = object(v, label)
    const cell = integer(p.cell, [0, size - 1], label + '.cell')
    valid(!used.has(cell), label + '.cell')
    used.add(cell)
    return {
      cell,
      edge: pick(edges, p.edge, label + '.edge'),
      channel: pick(channels, p.channel, label + '.channel'),
      write: pick(writes, p.write, label + '.write'),
    }
  })
  return { base, layers, plates: plates.sort((a, b) => a.cell - b.cell) }
}
