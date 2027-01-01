/** @file 把物件的信号与美术请求对接。只改变绘制，不更改碰撞、状态或掉落。 */
import type { ArtBook } from '../../author/index.ts'
import { walkerFrame, type CastItem, type LocalStamp } from '../../kit/index.ts'
import type { Game, Encounter, World, Plugin, GameBus, GameScope, NPC } from '../../engine/index.ts'
import {
  npcCostume,
  applyArt,
  layers,
  sampleSprite,
  walkingPoses,
  lookupArt,
  artStyle,
  costumeFrame,
  type SpriteDirector,
  type Costume,
  type CostumeView,
  type ArtMatch,
  type SpriteSample,
} from '../../player/index.ts'
import { agentMarker } from './logic/acting.ts'
import { strideSignals } from './stride.ts'
import { fixturePose } from './receipt.ts'

const directions = new WeakMap<World | Encounter, SpriteDirector>()

/** @brief 同一个剧本可以被独立的预览、试玩和插件多次装载。状态跟随这次房间或战斗的作用域。 */
export function assignDirector(stage: World | Encounter, director: SpriteDirector) {
  directions.set(stage, director)
  director.scope.own(() => {
    if (directions.get(stage) === director) directions.delete(stage)
  })
}

/** @brief 上一次切换后 400 毫秒内按进度播放过渡，没有相应标签则回退到稳定状态。 */
export function fixtureArt(pick: Costume, view: Readonly<CostumeView>) {
  if (view.place !== 'npc') return
  fixturePoses(pick.poses, view.game.world, view.npc)
}
function fixturePoses(poses: Costume['poses'], world: World, npc: NPC) {
  const { active, changed } = fixturePose(world, npc)
  if (active === undefined) return
  poses.unshift({ name: active ? 'on' : 'off' })
  if (changed !== undefined)
    poses.unshift({ name: active ? 'turnOn' : 'turnOff', progress: changed / 0.4 })
}

/** @brief 纯排版查询，与绘制使用同一批开关、方向和动作选择。 */
export function focusCostume(game: Game, npc: NPC, time: number) {
  const pick = npcCostume(game, npc, time)
  fixturePoses(pick.poses, game.world, npc)
  directions.get(game.world)?.adapt(pick)
  return pick
}

const painters = new WeakMap<GameBus, GameScope>()
const frames = new WeakMap<object, number>()
let serial = 0
function identity(obj: object) {
  if (!frames.has(obj)) frames.set(obj, ++serial)
  return frames.get(obj)!
}

// 和 drawSprite 共用整数落脚点。移动只改变取样框内的偏移，方向、镜像、动作由实际采到的帧决定。
function localFrame(
  painter: GameScope,
  slot: string,
  art: ArtMatch,
  at: { x: number; y: number },
  sample: SpriteSample,
): LocalStamp {
  return {
    local: JSON.stringify([identity(painter), slot, identity(sample.frame), sample.options.flipX]),
    x: Math.round(at.x + (art.binding.dx ?? 0)),
    y: Math.round(at.y + (art.binding.dy ?? 0)),
  }
}

/**
 * @brief 只缓存当前房间可确定像素完全相同的独立物件。
 * @details 必须是剧本唯一的地图造型层。动画轨、挂件、插件、警觉标记或交谈接管后逐帧绘制。开关使用与画笔一致的过渡帧。
 */
export function artStamp({ who }: CastItem) {
  if (who.kind !== 'npc') return
  const { game, npc, time } = who
  const painter = painters.get(game.events)
  if (!painter || !layers.npc.sole(painter) || !npc.tags?.includes('pier-piece')) return
  const world = game.world
  if (world.interlocutor === npc.id || agentMarker(world, npc.id)) return
  const slot = 'npc/' + npc.id
  if (directions.get(world)?.stance(slot)) return
  const art = lookupArt(game.events, slot)
  if (!art || art.binding.routes?.length) return
  const style = artStyle(costumeFrame('npc'), art.binding)
  const actor = world.agent(npc.id)
  const poses: Costume['poses'] = actor ? npcCostume(game, npc, time).poses : [{ name: 'idle' }]
  fixturePoses(poses, world, npc)
  const sample = sampleSprite(art.source.asset, poses, time, style)
  if (actor) return localFrame(painter, slot, art, npc, sample)
  return JSON.stringify([identity(painter), slot, identity(sample.frame), npc.x, npc.y])
}

/**
 * @brief 步行的落脚点与纹理独立。一帧换方向、倒地、镜像或切换素材时会生成另一份局部印记。
 * @details 造型层的额外挂件或运行时插件可能自行改变像素，有此类画笔时交还逐帧合成。
 */
export function mapStamp(item: CastItem): LocalStamp | string | undefined {
  const { who } = item
  if (who.kind !== 'walker') return artStamp(item)
  const { game, index, actor, time } = who
  const painter = painters.get(game.events)
  if (layers.walker.active(game.events) && (!painter || !layers.walker.sole(painter))) return
  const member = game.party[index]
  const slot = 'walker/' + (member.id ?? index)
  const art = painter && lookupArt(game.events, slot)
  if (art && painter) {
    if (art.binding.routes?.length || directions.get(game.world)?.stance(slot)) return
    const poses = walkingPoses(actor)
    if (!member.hp) poses.unshift({ name: 'ko' })
    const sample = sampleSprite(
      art.source.asset,
      poses,
      time,
      artStyle(costumeFrame('walker'), art.binding),
    )
    return localFrame(painter, slot, art, actor, sample)
  }
  const frame = walkerFrame(index, actor, time, !member.hp)
  return {
    local: JSON.stringify(['walker', identity(frame), actor.dir === 'left']),
    x: Math.round(actor.x),
    y: Math.round(actor.y),
  }
}

/** @brief 与美术编辑器和 DOM 无关的游戏内插件。优先级较低，便于作者覆盖。 */
export function costumes(book: ArtBook): Plugin {
  return {
    id: 'pier/art',
    api: 1,
    setup(api) {
      painters.set(api.events, api)
      if (Object.values(book.bindings).some((b) => b.walkCycle))
        api.forRooms(({ world }, scope) => {
          strideSignals(api.game, world, scope, book, (slot) => {
            const d = directions.get(world)
            return !!(d?.at(slot) || d?.stance(slot))
          })
        })
      api.own(() => {
        if (painters.get(api.events) === api) painters.delete(api.events)
      })
      return applyArt(api, book, {
        priority: -10,
        plan(pick, view) {
          fixtureArt(pick, view)
          directions.get('battle' in view ? view.battle : view.game.world)?.adapt(pick)
        },
      })
    },
  }
}
