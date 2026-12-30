/** @file 按插件作用域安装角色原画。动作筛选与图集解码、物件逻辑和剧情脚本分离。 */
import type { Actor, GameScope, NPC } from '../engine/index.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import { readArtBook, type ArtBook, type ArtBinding } from '../author/cast.ts'
import { drawAsset, prepareSprite } from './sprite-art.ts'
import { costumeFrame, spriteCostume, walkingPoses, type Costume } from './costume.ts'
import { layers, type WorldView, type SpriteView } from './layers.ts'

/** @brief 原始对象和画布上下文。npc 和 walker 使用地图坐标，其他场合与 layers.sprite 相同。 */
export type CostumeView =
  | SpriteView
  | (WorldView & { place: 'walker'; actor: Actor; index: number })
  | (WorldView & { place: 'npc'; npc: NPC })

/** @brief 运行时可改目标、动作优先顺序、局部时钟、锚点和位置。返回 false 将本次处理交还给下一层。 */
export interface CostumeOptions {
  priority?: number
  preload?: boolean
  plan?: (costume: Costume, view: Readonly<CostumeView>) => void | false
}

/** @brief 把作者使用的整数百分比和自动缩放标记转成采样参数。 */
export function artStyle(pick: Pick<Costume, 'anchor' | 'fit'>, binding: Readonly<ArtBinding>) {
  return {
    anchor: pick.anchor,
    fit: pick.fit,
    rate: (binding.rate ?? 100) / 100,
    scale: binding.scale || undefined,
    aliases: binding.aliases,
    flipX: binding.flip,
  }
}

function mapCostume(view: Extract<CostumeView, WorldView & { place: 'walker' | 'npc' }>): Costume {
  const { game, time } = view
  const base = { time, ...costumeFrame(view.place) }
  if (view.place === 'walker') {
    const { actor, index } = view
    const hero = game.party[index]
    const poses = walkingPoses(actor)
    if (!hero.hp) poses.unshift({ name: 'ko' })
    return { ...base, x: actor.x, y: actor.y, slots: ['walker/' + (hero.id ?? index)], poses }
  }
  const { npc } = view,
    w = game.world
  const actor = w.agent(npc.id)
  const poses = actor ? walkingPoses(actor) : [{ name: 'idle' }]
  if (actor) poses.unshift({ name: actor.state })
  if (npc.id === w.interlocutor) poses.unshift({ name: 'speak' })
  const slots = ['npc/' + npc.id]
  if (npc.prefab) slots.push('prefab/' + npc.prefab)
  for (const tag of npc.tags ?? []) slots.push('tag/' + tag)
  return { ...base, x: npc.x, y: npc.y, slots, poses }
}

/** @internal 图集与脚本轨共用一组分派和生命周期。 */
export function costumeLayer(
  scope: GameScope,
  paint: (view: CostumeView, next: () => void) => void,
  priority: number,
) {
  const remove = [
    layers.sprite.wrap(scope, paint, priority),
    layers.walker.wrap(scope, (view, next) => paint({ ...view, place: 'walker' }, next), priority),
    layers.npc.wrap(scope, (view, next) => paint({ ...view, place: 'npc' }, next), priority),
  ]
  return () => {
    for (const cleanup of remove) cleanup()
  }
}

/** @internal 按实际出现的位置选择世界或战斗姿势。 */
export function costumeOf(view: CostumeView) {
  return view.place === 'npc' || view.place === 'walker' ? mapCostume(view) : spriteCostume(view)
}

/**
 * @brief 为该作用域安装可卸载的原画。缺少绑定时保留原主题，旧项目不需要额外图集。
 * @details 安装前校验所有图像与引用。图集按身份共享，动作取自当前对象，不在绘制时推进脚本或发送事件。
 */
export function applyArt(scope: GameScope, input: ArtBook, options: CostumeOptions = {}) {
  const book = readArtBook(input)
  const byId = new Map(book.sources.map((row) => [row.id, row.asset]))
  if (options.preload) for (const image of byId.values()) prepareSprite(image)
  const paint = (view: CostumeView, next: () => void) => {
    const pick = costumeOf(view)
    const result = options.plan?.(pick, view)
    synchronous(result)
    if (result === false) return next()
    for (const slot of pick.slots) {
      const binding = book.bindings[slot]
      if (!binding) continue
      drawAsset(
        view.c,
        byId.get(binding.source)!,
        pick.x + (binding.dx ?? 0),
        pick.y + (binding.dy ?? 0),
        pick.poses,
        pick.time,
        artStyle(pick, binding),
      )
      return
    }
    next()
  }
  return costumeLayer(scope, paint, options.priority ?? 0)
}
