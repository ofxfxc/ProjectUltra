/** @file 画面按脚底 y 排序，追击中的浮动高度与阴影相互独立。 */
import { focusCostume } from './costumes.ts'
import { gestureAt } from './logic/acting.ts'
import { lensIn } from './lens/binding.ts'
import { paintField } from './lens/view.ts'
import { weatherIn } from './weather.ts'
import { drawReveal } from './reveal.ts'
import { groundLayer } from './ground.ts'
import { drawReceipts, fixturePose } from './receipt.ts'
import type { Game } from '../../engine/index.ts'
import {
  drawHarbor,
  drawGarden,
  gardenKind,
  drawFixture,
  fixtureIcons,
  drawCast,
  drawPrompt,
  keeper,
  drawEnemy,
  outlined,
  type Cast,
  type GardenTile,
  type Ink,
} from '../../kit/index.ts'

/** @brief 和怪物战斗后的两种结局改变灯光。威胁标记直接取自当前 NPC 的警觉状态。 */
export function drawMap(c: Ink, g: Game, t: number, hidePrompt = false, flat = false) {
  const camera = flat ? undefined : lensIn(g.world)
  if (camera)
    paintField(
      c,
      g,
      t,
      camera,
      (ctx, cutout) => drawTerrain(ctx, g, t, cutout),
      people,
      hidePrompt,
      (ctx) => weatherIn(g.world)?.draw(ctx),
    )
  else {
    drawTerrain(c, g, t)
    drawPeople(c, g, t)
    weatherIn(g.world)?.draw(c)
    if (!hidePrompt) drawPrompt(c, g, { fit: 'clip', costume: (npc) => focusCostume(g, npc, t) })
  }
  drawReveal(c, g)
}

function drawTerrain(c: Ink, g: Game, t: number, cutout?: readonly GardenTile[]) {
  const board = g.world.tiles
  if (board.get(groundLayer, 0, 0) !== undefined) {
    c.fillStyle = '#080c21'
    c.fillRect(0, 0, 768, 432)
    drawGarden(
      c,
      (col, row) => gardenKind(board.get(groundLayer, col, row) ?? 0),
      t,
      undefined,
      cutout?.length ? (tile) => !cutout.includes(tile) : undefined,
    )
  } else drawHarbor(c, t, g.world.has('safe') ? 1 : g.world.has('quiet') ? 0 : 0.66)
}

/** @brief 单独合成角色和物件，方便在绘制新地形时保留脚底顺序。 */
export function drawPeople(c: Ink, g: Game, t: number) {
  drawCast(c, g, t, people)
  drawReceipts(c, g.world)
}

const people: Cast = {
  objects(ctx, npc, world, time) {
    if (npc.tags?.includes('pier-piece')) {
      const icon = fixtureIcons.find((name) => npc.tags?.includes('art/' + name))
      if (icon) return drawFixture(ctx, icon, npc.x, npc.y, time, fixturePose(world, npc))
    }
    if (npc.id !== 'stray') {
      keeper(ctx, npc.x, npc.y, time)
      return
    }
    const actor = world.agent(npc.id)
    const x = Math.round(npc.x),
      y = Math.round(npc.y)
    ctx.fillStyle = '#090d28aa'
    ctx.fillRect(x - 14, y - 3, 28, 5)
    ctx.fillRect(x - 10, y - 5, 20, 9)
    ctx.save()
    ctx.translate(x, y - 27 + Math.round(3 * Math.sin(time * 5.5)))
    ctx.scale(0.23, 0.23)
    drawEnemy(ctx, 0, 0, 0, time * (actor?.running ? 1.7 : 1), 0)
    ctx.restore()
  },
  mark(ctx, npc, world) {
    const actor = world.agent(npc.id)
    if (!actor) return
    const reaction = gestureAt(world, npc.id)
    if (reaction && reaction.sign !== 'none') return
    const x = Math.round(npc.x),
      y = Math.round(npc.y)
    if (actor.state === 'alert') outlined(ctx, '!', x, y - 72, 30, '#ff496a')
    if (actor.state === 'search') outlined(ctx, '?', x, y - 70, 23, '#ffe67a')
  },
}
