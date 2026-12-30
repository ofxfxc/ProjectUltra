/** @file 在灵魂输入与碰撞之间组合控制规则。不干涉计时和弹体生命周期。 */
import type { Arena } from '../arena.ts'
import type { GameScope } from '../events/game-events.ts'
import { Pipeline } from '../events/pipeline.ts'
import type { Point } from './model.ts'
import type { BoardPose } from './board.ts'

/** @brief 当前控制输入。target 是屏幕坐标，传给物理步时自动换算成旋转框内的局部坐标。 */
export interface ArenaInput {
  held: ReadonlySet<string>
  target?: Readonly<Point>
}

/** @brief 移动前的场内坐标与环境。dt 为本物理步的秒数。target 已转为局部坐标。 */
export interface SoulMotion extends ArenaInput {
  arena: Arena
  box: Readonly<BoardPose>
  from: Readonly<Point>
  dt: number
}

function validatePoint(p: Point) {
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new RangeError('控制规则产生无效坐标')
}

/** @internal 输入按宿主更新采样，移动按物理步采样。 */
export function controllers(scope: GameScope) {
  const controls = new Pipeline<ArenaInput, Arena>(scope, 'arena.controls', (input) => {
    if (!input || typeof input.held?.has !== 'function') throw new TypeError('控制规则须返回按键集合')
    if (input.target !== undefined) validatePoint(input.target)
  })
  const motion = new Pipeline<Point, SoulMotion>(scope, 'soul.motion', validatePoint)
  return { controls, motion }
}
