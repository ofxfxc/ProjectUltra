/** @file 把一次选敌的光标、弱化和字幕避让绑定到同一份真实舞台采样。 */
import { visualEffects } from '../visuals.ts'
import { targetReadout, type EnemyPose, type Rect } from '../../engine/index.ts'
import { reaction } from '../effects/reaction.ts'
import { layers, type BattleView } from '../layers.ts'
import { styles } from '../styles.ts'
import type { EnemyPlacement } from './formation.ts'
import { aimLayout, paintAim, type AimStyle } from './aim.ts'

/** @internal 插画的局部占区随受击平移；没有提供时，沿用主题的左右留白和默认高度。 */
export function enemyBody(at: EnemyPlacement, move: { x: number; y: number }): Rect {
  const { x, y, scale, extent: r } = at
  const cx = x + move.x,
    cy = y + move.y
  if (r) return { x: cx + scale * r.x, y: cy + scale * r.y, w: scale * r.w, h: scale * r.h }
  const w = Math.max(1, at.clearance ?? Math.round(116 * scale))
  const h = Math.max(1, Math.ceil(92 * scale))
  return { x: cx - w, y: cy - h, w: w * 2, h: h * 2 }
}

/** @internal 未选敌时不运行样式链。选中时先求透明度，最后在全部立绘上方绘制标记。 */
export function focusEnemy(
  view: BattleView,
  positions: readonly EnemyPlacement[],
  poses: readonly EnemyPose[],
  theme?: AimStyle,
) {
  const { battle: b, time } = view
  const target = targetReadout(b)
  if (target?.side !== 'enemy') return
  const { index } = target,
    at = positions[index],
    pose = poses[index]
  if (!at?.scale || !pose) return
  const move = reaction(pose, visualEffects(b.events, 'battle'))
  if (!move.opacity) return
  const { x, y, scale } = at
  const body = enemyBody(at, move)
  const context = { ...view, target, index, x, y, scale, body, pose }
  const style = styles.aim.resolve(b.events, theme ?? {}, context)
  return {
    index,
    others: (style.others ?? 66) / 100,
    paint(occupied: Rect[], labels: Rect[]) {
      const geometry = aimLayout(
        body,
        style,
        [...occupied, ...labels],
        visualEffects(b.events, 'interface').reduceMotion ? 0 : time,
      )
      const mark = { ...context, style, ...geometry }
      layers.aim.draw(b.events, mark, () => paintAim(mark))
      if (style.shape !== 'hidden') occupied.push(geometry.bounds)
    },
  }
}
