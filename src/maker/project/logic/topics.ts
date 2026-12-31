/** @file 可直接由房间规则判定的结果。自定义消息只传字符串名和对象编号，不解释为脚本。 */
import type { Fact } from './model.ts'
import { tradeRoute, type TradeTopic } from './receipts.ts'
export const builtins = [
  'use.key',
  'use.contact',
  'use.script',
  'pursuit.notice',
  'pursuit.escape',
  'pursuit.contact',
  'dialogue.line',
  'dialogue.focus',
  'dialogue.commit',
  'dialogue.end',
  'scene.start',
  'scene.finish',
  'scene.skip',
  'drop.spawned',
  'drop.empty',
  'drop.blocked',
  'drop.cancelled',
  'drop.invalid',
  'pickup.taken',
  'pickup.full',
  'pickup.changed',
  'pickup.cancelled',
  'pickup.invalid',
  'save.saved',
  'save.occupied',
  'save.unavailable',
  'save.failed',
  'save.cancelled',
  'save.invalid',
  'battle.won',
  'battle.lost',
  'battle.escaped',
] as const
export type Builtin = (typeof builtins)[number]
export type Topic = Builtin | `msg.${string}` | `cue.${string}`
export const defaultName = 'echo'
export const nameLimit = 32
export const isName = (name: unknown): name is string =>
  typeof name === 'string' &&
  name.length <= nameLimit &&
  /^[\p{L}\p{N}_-][\p{L}\p{N}\p{M}_-]*$/u.test(name)
/** @brief 输入法、导入剧本与插件使用相同的 Unicode 规范形式。 */
export function messageName(raw: unknown) {
  if (typeof raw !== 'string' || raw.length > nameLimit * 4) return
  const v = raw.normalize('NFC')
  if (isName(v)) return v
}
export function isTopic(v: unknown): v is Topic {
  return (
    typeof v === 'string' &&
    (v.startsWith('msg.') || v.startsWith('cue.') ? isName(v.slice(4)) : builtins.includes(v as Builtin))
  )
}
/** @brief 不同条件可以共享同一条观察记录，时限或者对象不同才需要分开。 */
export interface Watch {
  topic: Topic | TradeTopic
  actor: string
  within: number
}
export function watchFor(f?: Fact): Watch | undefined {
  if (f?.type === 'trade') return tradeRoute(f)
  if (f?.type === 'heard') return f
}
export function watchId(item: Watch) {
  return item.topic + '@' + item.actor + '#' + item.within
}
