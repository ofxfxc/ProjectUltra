/** @file 战斗站位。立绘、准星、气泡和动作终点使用同一坐标，不依赖编辑器或 DOM。 */
import type { Plugin } from '../../engine/index.ts'
import { styles } from '../../player/index.ts'
import { hasLineup } from './lineups.ts'
import type { Draft } from './draft.ts'
import { defaultBlocking, members } from './members.ts'

/** @brief 只有实际写过站位的角色才修改默认值。作者插件仍可按回合和场景覆盖。 */
export function stageBlocking(draft: Draft): Plugin | undefined {
  const positions = new Map(
    members(draft)
      .filter(({ role }) => role.blocking)
      .map(({ key, role }) => [key, { ...defaultBlocking, ...role.blocking }]),
  )
  if (!positions.size) return
  return {
    id: 'pier/formation',
    api: 1,
    setup(scope) {
      styles.formation.patch(
        scope,
        (p, { battle, index, count, shift }) => {
          if (!hasLineup(draft, battle.id)) return p
          const settings = positions.get(battle.combat.agents[index]?.id)
          if (!settings) return p
          const { dx, dy, size, alone, edge, travel } = settings
          // 弹幕阶段收回作者的偏移量和额外缩放，给场地让出空间。
          const at = 1 - Math.max(0, Math.min(1, shift))
          const scale = p.scale * (1 + ((count === 1 ? alone : size) / 100 - 1) * at)
          return {
            ...p,
            x: Math.round(p.x + dx * at),
            y: Math.round(p.y + dy * at),
            scale,
            clearance: Math.round(edge * scale),
            reflow: travel / 1000,
          }
        },
        -10,
      )
    },
  }
}
