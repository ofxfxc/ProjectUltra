/** @file 可跨物件、地图和战斗传递的开关。只通过剧情进度读写。 */
import type { World } from '../../engine/index.ts'

export const channels = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
] as const
export const writes = ['on', 'off', 'toggle'] as const
export const pulses = ['none', ...writes] as const
export type Channel = (typeof channels)[number]
export type Write = (typeof writes)[number]
export const wire = (channel: Channel) => 'pier.circuit.' + channel

/** @brief 进度请求可被 script:before 改写或否决。以实际提交的状态作为返回值。 */
export function send(world: World, channel: Channel, write: Write) {
  const flag = wire(channel)
  const on = write === 'on' || (write === 'toggle' && !world.has(flag))
  world.record(on ? { set: flag } : { clear: flag })
  return world.has(flag)
}
