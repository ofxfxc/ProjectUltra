/** @file 地图画笔与角色绘制。 */
import type { Game } from 'project-ultra'
import { drawHarbor, drawCast, drawPrompt, type Ink } from 'project-ultra/kit'

/** @brief 剧情标记覆盖灯塔亮度。背景、地面角色、交互提示按序绘制。 */
export function drawMap(c: Ink, g: Game, t: number) {
  drawHarbor(c, t, g.world.has('safe') ? 1 : g.world.has('quiet') ? 0 : 0.66)
  drawCast(c, g, t)
  drawPrompt(c, g)
}
