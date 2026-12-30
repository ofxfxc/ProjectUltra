/** @file 单个角色或一条规则使用的弹幕次序。运行进度属于实际参战的 EnemyAgent。 */
import { Playlist, playlistOrders, type PlaylistOrder } from '../../engine/index.ts'
import { object, pick, valid, integer } from './schema.ts'
export const maxSteps = 32
export const maxSeed = 0xffffffff
/** @brief rest 也是一步，可以让对手说话、改菜单或发信号但不发射。 */
export type Step = number | 'rest'
export interface Series {
  order: PlaylistOrder
  steps: Step[]
  /** @brief 留空时按角色与规则分流。显式共享种子可安排同时换招。 */
  seed?: number
}
export type Outcome = Step | Series
export type Fallback = Outcome | 'cycle'

export function readOutcome(v: unknown, count: number, name: string): Outcome {
  const step = (value: unknown, key: string) =>
    value === 'rest' ? 'rest' : integer(value, [0, count - 1], key)
  if (!v || typeof v !== 'object') return step(v, name)
  const src = object(v, name)
  valid(
    Array.isArray(src.steps) && src.steps.length > 0 && src.steps.length <= maxSteps,
    name + '.steps',
  )
  return {
    order: pick(playlistOrders, src.order, name + '.order'),
    steps: Array.from(src.steps, (x, i) => step(x, name + '.steps.' + i)),
    ...(src.seed !== undefined && { seed: integer(src.seed, [0, maxSeed], name + '.seed') }),
  }
}

/** @brief 只读预览与实际选招使用完全相同的下标、种子和播放算法。 */
export function seriesTrack(order: Series, owner: string, rule = 0) {
  const actor = Number(owner.slice(6)) || 0
  const seed = (Math.imul(actor + 1, 0x9e3779b1) ^ Math.imul(rule, 0x85ebca6b)) >>> 0
  return new Playlist(order.steps, order.order, order.seed ?? seed)
}

export function usesWave(outcome: Fallback | undefined, index: number) {
  return typeof outcome === 'object' ? outcome.steps.includes(index) : outcome === index
}

/** @brief 迁移序列中的每个位置，包括重复出现的同一波。调用前由 linked 确认能否删除。 */
export function moveReferences(value: Outcome, index: number, offset: number): Outcome {
  const shift = (n: Step) => (typeof n === 'number' && n >= index ? n + offset : n)
  return typeof value === 'object' ? { ...value, steps: value.steps.map(shift) } : shift(value)
}
