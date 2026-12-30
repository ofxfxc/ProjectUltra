/** @file 敌方阵型。立绘、光标、伤害、攻击轨迹和气泡共用同一个采样结果。 */
import type { Encounter, Point } from '../../engine/index.ts'
import { styles } from '../styles.ts'

/** @brief 立绘中心与缩放。clearance 可指定左侧给身体让出的距离。 */
export interface EnemyPlacement extends Point {
  scale: number
  clearance?: number
}

/** @brief shift 从站定的 0 到闪避期间的 1，entrance 为尚未完成的入场比例。 */
export interface FormationContext {
  battle: Encounter
  index: number
  shift: number
  entrance: number
}

/** @brief 默认站位，无需创建战斗，可用于美术工具和对白预览。 */
export function foeAnchor(count: number, index: number, shift = 0, entrance = 0): Point {
  const single = count === 1
  const column = count > 3 ? Math.floor(index / 3) : 0
  const rows = count > 3 ? Math.min(3, count - column * 3) : count
  const last = Math.max(1, Math.ceil(count / 3) - 1)
  const rest = single ? 560 : count > 3 ? 480 + (column * 194) / last : index % 2 === 0 ? 572 : 511
  const dodge = single ? 643 : count > 3 ? 555 + (column * 140) / last : 609
  return {
    x: Math.round(rest + (dodge - rest) * shift + 28 * entrance * entrance),
    y: single ? Math.round(102 + 11 * shift) : Math.round((((index % 3) + 0.5) * 260) / rows),
  }
}

/** @brief 将当前遭遇的样式按一次采样合并。传入相同的过渡进度可以将插件特效对齐到敌人。 */
export function enemyPlacement(
  battle: Encounter,
  index: number,
  shift = 0,
  entrance = 0,
): EnemyPlacement {
  const n = battle.combat.enemies.length
  const rest = n === 1 ? 1 : n === 2 ? 0.54 : n === 3 ? 0.37 : Math.min(0.32, 0.88 / Math.ceil(n / 3))
  const scale = rest + ((n === 1 ? 0.75 : Math.min(0.31, rest)) - rest) * shift
  const at = foeAnchor(n, index, shift, entrance)
  const pose = styles.formation.resolve(
    battle.events,
    { ...at, scale },
    { battle, index, shift, entrance },
  )
  return { ...pose, clearance: pose.clearance ?? Math.round(116 * pose.scale) }
}
