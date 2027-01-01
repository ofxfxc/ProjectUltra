/** @file 仅对当前最上层的临时活动绘制一次，不改变战斗或地图的状态机。 */
import {
  Activity,
  topActivity,
  type ActivityOptions,
  type GameBus,
  type GameScope,
} from '../engine/index.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import type { Ink } from './paint.ts'

/** @brief 默认接着底层游戏画面绘制，可先填满整屏替换底图。 */
export interface ActivityView extends ActivityOptions {
  /** @brief 顶层完全覆盖画布时跳过底层地图、战斗和对白绘制。默认保留底层。 */
  opaque?: boolean
  draw: (c: Ink, activity: Activity) => void
}
const views = new WeakMap<Activity, Pick<ActivityView, 'draw' | 'opaque'>>()

/** @brief 宿主本帧能否省去底层绘图。只查询最上层，透明活动仍显示原场景。 */
export function coversScene(events: GameBus) {
  const active = topActivity(events)
  return !!active && views.get(active)?.opaque === true
}

/** @brief 以当前模式的作用域启动可绘制活动。帧间状态由 step、start 和 end 维护。 */
export function present(owner: GameScope, options: ActivityView) {
  const activity = new Activity(owner, options)
  if (!activity.scope.disposed) views.set(activity, { draw: options.draw, opaque: options.opaque })
  return activity
}

/** @brief 自定义 Canvas 宿主在场景和 UI 之后调用。重绘不会提前结算。 */
export function drawActivity(c: Ink, events: GameBus) {
  const activity = topActivity(events)
  if (!activity) return
  const draw = views.get(activity)?.draw
  if (!draw) return
  c.save()
  try {
    synchronous(draw(c, activity))
  } catch (error) {
    activity.fail('draw', error)
  } finally {
    c.restore()
  }
}
