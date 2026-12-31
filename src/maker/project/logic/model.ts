/** @file 房间规则的可保存描述。代码扩展可直接将任意谓词和动作交给 TriggerSet。 */
import type { TradeFact } from './receipts.ts'
import { cargoOrders, type Quantity, type CargoOrder } from './cargo.ts'
import type { GestureOrder } from './gesture.ts'
import { mobileActions, type MotionAction } from './motion.ts'
import type { NpcStatus, Direction, Rect, TriggerEdge, FollowerStatus } from '../../../engine/index.ts'
import type { GardenTile } from '../../../kit/index.ts'
import type { Topic } from './topics.ts'
import type { PatchKey } from '../ground.ts'
import type { Channel, Write } from '../signals.ts'

export const checks = [
  'area',
  'gate',
  'shot',
  'present',
  'distance',
  'sight',
  'tile',
  'facing',
  'patrol',
  'journey',
  'escort',
  'stock',
  'quantity',
  'trade',
  'key',
  'heard',
  'always',
] as const
export const orders = [
  'wire',
  'call',
  'focus',
  'sound',
  'depart',
  'hold',
  'recall',
  'broadcast',
  'gesture',
  ...mobileActions,
  ...cargoOrders,
] as const
export const comparisons = ['all', 'any', 'one'] as const
export const phases = ['enter', 'pulse', 'leave'] as const
export const stocks = ['money', 'bag', 'leader', 'ally'] as const
export const keys = [
  'ok',
  'back',
  'menu',
  'view',
  'up',
  'down',
  'left',
  'right',
  'previous',
  'next',
] as const
export const states = ['patrol', 'alert', 'chase', 'search', 'return'] as const
export const escortStates = [
  'trail',
  'holding',
  'moving',
  'arrived',
  'returning',
  'blocked',
] as const satisfies readonly FollowerStatus[]
export const escortSpeed = [1, 960] as const
export const sounds = [
  'notice',
  'bellLow',
  'bellHigh',
  'railway',
  'chest',
  'jump',
  'pulse',
  'door',
  'evade',
  'magic',
  'freeze',
  'save',
  'step',
  'chuckle',
  'projector',
  'shutter',
  'filmBreak',
] as const
export const limits = {
  rules: 32,
  checks: 8,
  orders: 8,
  ms: 600000,
  period: 80,
  title: 36,
  radius: 900,
  count: 999999,
} as const
export type FactKind = (typeof checks)[number]
export type OrderKind = (typeof orders)[number]

/** @brief actor 和 other 是房间对象的稳定编号。区域以地图逻辑坐标表示，闭左开右。 */
export type Fact = { not?: boolean } & (
  | { type: 'area'; actor: string; box: Rect }
  | { type: 'gate'; key: PatchKey }
  | { type: 'shot'; shot: string; settled: boolean }
  | { type: 'present'; actor: string }
  | { type: 'distance'; actor: string; other: string; radius: number }
  | { type: 'sight'; actor: string; other: string; radius: number; angle: number }
  | { type: 'tile'; actor: string; tile: GardenTile }
  | { type: 'facing'; actor: string; dir: Direction }
  | { type: 'patrol'; actor: string; state: (typeof states)[number] }
  | { type: 'journey'; actor: string; state: NpcStatus }
  | { type: 'escort'; ally?: number; state: FollowerStatus }
  | TradeFact
  | Quantity
  | { type: 'stock'; ally?: number; stock: (typeof stocks)[number]; min: number }
  | { type: 'key'; key: (typeof keys)[number]; held: boolean }
  | { type: 'heard'; actor: string; topic: Topic; within: number }
  | { type: 'always' }
)

/** @brief 同一组可在进入、维持和解除时做不同的事。调用对象沿用其本身的交互、对话、掉落与存档逻辑。 */
export type Order = {
  phase: TriggerEdge['phase']
  /** @brief 动作成功后发出的房间消息。异步移动成功仅指接单，终点由旅程状态或路标判定。 */
  onDone?: string
  /** @brief 被拒、被取消或抛出异常后的消息。离开房间时不穿透到下一张地图。 */
  onFail?: string
} & (
  | { type: 'wire'; channel: Channel; write: Write }
  | { type: 'call'; actor: string }
  | { type: 'broadcast'; actor: string; name: string }
  | CargoOrder
  | MotionAction
  | GestureOrder
  | { type: 'depart'; ally?: number; x: number; y: number; speed: number; dir: Direction | 'keep' }
  | { type: 'hold'; ally?: number; dir: Direction | 'keep' }
  | { type: 'recall'; ally?: number; speed: number }
  | { type: 'focus'; shot: string; snap: boolean }
  | { type: 'sound'; sound: (typeof sounds)[number] }
)

/** @brief 延迟和周期使用毫秒，概率在进入时只取一次，离开动作跟随当次结果。once 按存档和房间隔离。 */
export interface RoomRule {
  id: string
  title: string
  enabled: boolean
  match: (typeof comparisons)[number]
  rise: number
  fall: number
  period: number
  chance: number
  once: boolean
  tests: Fact[]
  actions: Order[]
}

/** @brief 用未占用的标识创建一条区域机关。名称只显示在编辑器，改名不影响存档。 */
export function newRule(list: readonly RoomRule[], channel: Channel = 'A'): RoomRule {
  let n = 1
  while (list.some((r) => r.id === 'event-' + n)) n++
  return {
    id: 'event-' + n,
    title: '',
    enabled: true,
    match: 'all',
    rise: 0,
    fall: 0,
    period: 0,
    chance: 100,
    once: false,
    tests: [{ type: 'area', actor: '$hero', box: { x: 312, y: 168, w: 144, h: 96 } }],
    actions: [{ type: 'wire', phase: 'enter', channel, write: 'on' }],
  }
}

/** @brief 需要一名跟随者的操作或判断，省略 ally 时仍指向首位同伴。 */
export function forCompanion(
  row: Fact | Order,
): row is Extract<Fact | Order, { type: 'depart' | 'hold' | 'recall' | 'escort' | 'stock' }> &
  ({ type: 'depart' | 'hold' | 'recall' | 'escort' } | { stock: 'ally' }) {
  return (
    row.type === 'depart' ||
    row.type === 'hold' ||
    row.type === 'recall' ||
    row.type === 'escort' ||
    (row.type === 'stock' && row.stock === 'ally')
  )
}
