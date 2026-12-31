/** @file 按脚底纵坐标混合队伍、道具和 NPC。 */
import type { Game, World, NPC, Projection } from '../engine/index.ts'
import { styles, type DepthContext } from '../player/styles.ts'
import { layers } from '../player/layers.ts'
import type { Ink } from '../player/paint.ts'
import { drawWalker } from './walkers.ts'
import type { FieldEffects } from '../player/effects/local-pose.ts'
import { decorate } from './field/effects.ts'
import { inFront } from './field/facing.ts'
import { keeper } from './sprites.ts'

/** @brief 额外的遮挡层。y 为物件接触地面的纵坐标。 */
export type Prop = {
  id?: string
  plane?: number
  x?: number
  y: number
  alpha?: number
  draw: (c?: Ink) => void
}

/** @brief 一次场景采样得到的可重绘对象。x 和 foot 是原锚点，y 是经过深度规则修正后的排序位置。 */
export interface CastItem {
  who: DepthContext
  effects?: FieldEffects
  x: number
  foot: number
  y: number
  plane: number
  alpha: number
  draw: (c: Ink) => void
}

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
export function collectCast(
  canvas: Ink,
  game: Game,
  time: number,
  { props, mark, objects = defaultNPC, walker = drawWalker }: Cast = {},
  camera?: Projection,
) {
  const world = game.world
  const cast: CastItem[] = []
  const add = (prop: Prop, who: DepthContext) => {
    const { plane, y, alpha, pose, marks } = styles.depth.resolve(
      game.events,
      { plane: prop.plane ?? 0, y: prop.y, alpha: prop.alpha ?? 1 },
      who,
    )
    const x = prop.x ?? 0,
      foot = prop.y
    const effects = pose || marks?.length ? { pose, marks } : undefined
    cast.push({
      who,
      x,
      foot,
      plane,
      y,
      alpha,
      ...(effects && { effects }),
      draw: effects ? decorate(who, x, foot, prop.draw, effects) : prop.draw,
    })
  }
  if (props) {
    const extra: Prop[] = []
    props(canvas, world, extra)
    for (const p of extra) add(p, { game, time, kind: 'prop', id: p.id })
  }
  const actors = [world.hero, ...world.followers].map((actor, index) =>
    styles.walker.active(game.events)
      ? styles.walker.resolve(game.events, { ...actor }, { game, time, index, camera })
      : actor,
  )
  const hero = actors[0]
  for (const npc of world.npcs) {
    if (npc.zone) continue
    const occludes = camera
      ? inFront(camera, hero, npc)
      : npc.y > hero.y && npc.y - hero.y < 66 && Math.abs(hero.x - npc.x) < 30
    add(
      {
        x: npc.x,
        y: npc.y,
        alpha: occludes ? 0.45 : 1,
        draw(c = canvas) {
          layers.npc.draw(game.events, { c, game, time, npc }, () => objects(c, npc, world, time))
          mark?.(c, npc, world, time)
        },
      },
      { kind: 'npc', game, time, npc },
    )
  }
  for (let i = actors.length - 1; i >= 0; i--) {
    const actor = actors[i]
    add(
      {
        x: actor.x,
        y: actor.y,
        alpha: camera && i && inFront(camera, hero, actor, 28) ? 0.66 : 1,
        draw(c = canvas) {
          layers.walker.draw(game.events, { c, game, time, index: i, actor }, () =>
            walker(c, i, actor, time, game.party[i].hp === 0),
          )
        },
      },
      { kind: 'walker', game, time, index: i, actor },
    )
  }
  return cast.sort((a, b) => a.plane - b.plane || a.y - b.y)
}

/** @brief 在原始地图坐标系中绘制已采样的一件物件。 */
export function paintCastItem(c: Ink, entry: CastItem) {
  if (!entry.alpha) return
  c.save()
  try {
    if (entry.alpha !== 1) c.globalAlpha *= entry.alpha
    entry.draw(c)
  } finally {
    c.restore()
  }
}

/** @brief 按脚底顺序画出队伍、物件和 NPC，与投影视图共用装扮和扩展钩子。 */
export function drawCast(c: Ink, game: Game, time: number, options: Cast = {}) {
  for (const item of collectCast(c, game, time, options)) paintCastItem(c, item)
}
