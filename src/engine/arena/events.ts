/** @file 弹幕场的可选事件。高频逐弹信号只在对应类型有直接订阅时构造。 */
import type { Arena } from '../arena.ts'
import type { Bullet, Shot, Contact, SoulMode } from './model.ts'
import type { BoardPose } from './board.ts'

/** @brief 同一个物理场中的活动弹体。id 不因弹体数组压缩而改变。 */
export interface ProjectileEvent {
  arena: Arena
  bullet: Bullet
}
/** @brief 物理步中的移除原因。整波销毁时使用作用域释放，无需逐个弹体派发。 */
export type Removal = 'expired' | 'outside' | 'consumed' | 'removed' | 'fault'
/** @brief 一位攻击者本波内的连续发射。多发同帧子弹只启动一次出手动作。 */
export interface Volley {
  source: number
  start: number
  index: number
  count: number
  first: string
}
/** @brief before、overlap、mode、reshape 可取消。step 每个物理步一次，适合批量处理。 */
export interface ArenaEvents {
  'arena:create': { arena: Arena }
  'arena:dispose': { arena: Arena }
  'arena:volley': ProjectileEvent & { volley: Readonly<Volley> }
  'arena:step': { arena: Arena; dt: number; held: ReadonlySet<string> }
  'arena:mode': { arena: Arena; previous: SoulMode; mode: SoulMode }
  'arena:reshape': { arena: Arena; pose: Partial<BoardPose>; seconds: number }
  'bullet:before': { arena: Arena; shot: Shot }
  'bullet:spawn': ProjectileEvent
  'bullet:tick': ProjectileEvent & { dt: number }
  'bullet:overlap': ProjectileEvent & { dt: number; moving: boolean; distanceSquared: number }
  'bullet:contact': ProjectileEvent & { contact: Contact }
  'bullet:remove': ProjectileEvent & { reason: Removal }
}
