/** @file 弹幕场的可选事件。高频逐弹信号只在对应类型有直接订阅时构造。 */
import type { Arena } from '../arena.ts'
import type { Bullet, Shot, Contact, SoulMode } from './model.ts'
import type { Outline } from './outline.ts'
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
  /** @brief 弹幕场已创建。可安装本场的控制和运动规则。 */
  'arena:create': { arena: Arena }
  /** @brief 场地正在清理。应集中释放本场数据。 */
  'arena:dispose': { arena: Arena }
  /** @brief 同一来源的一组发射刚开始。可用来触发敌人抬手和后坐。 */
  'arena:volley': ProjectileEvent & { volley: Readonly<Volley> }
  /** @brief 每个物理步运行弹幕脚本之前。适合批量处理。 */
  'arena:step': { arena: Arena; dt: number; held: ReadonlySet<string> }
  /** @brief 切换心的控制模式之前。可替换 mode。 */
  'arena:mode': { arena: Arena; previous: SoulMode; mode: SoulMode }
  /** @brief 战斗框准备变形。可改位置、尺寸、角度和过渡时长。 */
  'arena:reshape': { arena: Arena; pose: Partial<BoardPose>; seconds: number }
  /** @brief 变换凸轮廓之前。可改写归一化顶点、持续时间或取消。 */
  'arena:morph': { arena: Arena; outline?: Outline; seconds: number }
  /** @brief 轮廓已到达目标且灵魂已进入边界。被替换的轮廓不会发出此事件。 */
  'arena:morphed': { arena: Arena; outline?: Outline }
  /** @brief 创建弹体之前。修改 shot 影响本次发射。 */
  'bullet:before': { arena: Arena; shot: Shot }
  /** @brief 弹体实例已创建。可为单发安装独立行为。 */
  'bullet:spawn': ProjectileEvent
  /** @brief 显式监听后，每个活动弹体自身更新之前触发。 */
  'bullet:tick': ProjectileEvent & { dt: number }
  /** @brief 预判进入判定区域。可略过本次接触检查，不代表已经命中。 */
  'bullet:overlap': ProjectileEvent & { dt: number; moving: boolean; distanceSquared: number }
  /** @brief 物理接触已确认。检查命中、擦弹、格挡或拾取等种类。 */
  'bullet:contact': ProjectileEvent & { contact: Contact }
  /** @brief 单发弹体即将移除。整场释放时请使用场地作用域。 */
  'bullet:remove': ProjectileEvent & { reason: Removal }
}
