/** @file 按脚底纵坐标混合队伍、道具和 NPC。 */
import type { Game, World, NPC } from '../engine/index.ts'
import { layers } from '../player/layers.ts'
import type { Ink } from '../player/paint.ts'
import { drawWalker } from './walkers.ts'
import { keeper } from './sprites.ts'

/** @brief 额外的遮挡层。y 为物件接触地面的纵坐标。 */
export type Prop = { y: number; draw: () => void }

/** @brief 混合图层的可选绘图回调。 */
export interface Cast {
  objects?: (c: Ink, npc: NPC, world: World, time: number) => void
  /** @brief 贴图替换后继续显示的交互、警觉或其他状态标记，仍遵守遮挡顺序。 */
  mark?: (c: Ink, npc: NPC, world: World, time: number) => void
  props?: (c: Ink, world: World, cast: Prop[]) => void
  walker?: typeof drawWalker
}

function defaultNPC(c: Ink, npc: NPC, _world: World, time: number) {
  keeper(c, npc.x, npc.y, time)
}

/** @brief 按遮挡顺序绘制角色。隐藏的 NPC 和触发区不会参与排序。 */
export function drawCast(
  c: Ink,
  game: Game,
  time: number,
  { props, mark, objects = defaultNPC, walker = drawWalker }: Cast = {},
) {
  const world = game.world
  const cast: Prop[] = []
  props?.(c, world, cast)
  for (const npc of world.npcs) {
    if (npc.zone) continue
    cast.push({
      y: npc.y,
      draw() {
        c.save()
        if (npc.y > world.hero.y && npc.y - world.hero.y < 66 && Math.abs(world.hero.x - npc.x) < 30)
          c.globalAlpha *= 0.45
        layers.npc.draw(game.events, { c, game, time, npc }, () => objects(c, npc, world, time))
        mark?.(c, npc, world, time)
        c.restore()
      },
    })
  }
  const actors = [world.hero, ...world.followers]
  for (let i = actors.length - 1; i >= 0; i--) {
    const actor = actors[i]
    cast.push({
      y: actor.y,
      draw() {
        layers.walker.draw(game.events, { c, game, time, index: i, actor }, () =>
          walker(c, i, actor, time, game.party[i].hp === 0),
        )
      },
    })
  }
  cast.sort((a, b) => a.y - b.y)
  for (const entry of cast) entry.draw()
}
