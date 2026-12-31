/** @file 站务剧本的常用短句。所有函数返回可编辑的数据，没有内置回调和隐藏的计时器。 */
import type { Locale, Translation } from '../../project/schema.ts'
import type { Fact, Order, RoomRule } from '../../project/logic/model.ts'
import type { Topic } from '../../project/logic/topics.ts'
import type { Channel } from '../../project/signals.ts'
import type { PatchKey } from '../../project/ground.ts'
import { newGesture, type GestureOrder } from '../../project/logic/gesture.ts'

export function book(locale: Locale) {
  const rules: RoomRule[] = []
  function add(id: string, label: Translation, tests: Fact[], actions: Order[], rise = 0, once = false) {
    rules.push({
      id,
      title: label[locale],
      tests,
      actions,
      enabled: true,
      once,
      match: 'all',
      rise,
      period: 0,
      fall: 0,
      chance: 100,
    })
  }
  return { rules, add }
}
const phase = 'enter' as const
export const gate = (key: PatchKey, not = false): Fact => ({ type: 'gate', key, not })
export const heard = (actor: string, topic: Topic, within = 0): Fact => ({
  type: 'heard',
  actor,
  topic,
  within,
})
export const near = (actor: string, x: number, y: number, w: number, h: number): Fact => ({
  type: 'area',
  actor,
  box: { x, y, w, h },
})
export const set = (channel: Channel, on = true): Order => ({
  type: 'wire',
  phase,
  channel,
  write: on ? 'on' : 'off',
})
export const play = (sound: Extract<Order, { type: 'sound' }>['sound']): Order => ({
  type: 'sound',
  phase,
  sound,
})
export const call = (name: string): Order => ({ type: 'call', phase, actor: 'prop-' + name })
export const focus = (shot: string): Order => ({ type: 'focus', phase, shot, snap: false })
export const react = (
  actor: string,
  sign: GestureOrder['sign'],
  move: GestureOrder['move'],
  cue = '',
  extra: Partial<GestureOrder> = {},
): Order => ({ ...newGesture(actor), phase, move, sign, cue, ...extra })
export const recall = (ally: number): Order => ({ type: 'recall', phase, ally, speed: 194 })
