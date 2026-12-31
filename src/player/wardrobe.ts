/** @file 按插件作用域安装角色原画。动作筛选与图集解码、物件逻辑和剧情脚本分离。 */
import type { Actor, Game, GameBus, GameScope, NPC, Rect } from '../engine/index.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import {
  copyBinding,
  readArtBook,
  type ArtBook,
  type ArtBinding,
  type ArtSource,
} from '../author/cast.ts'
import { drawAsset, prepareSprite, spriteBounds } from './sprite-art.ts'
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
    walkCycle: binding.walkCycle,
    runCycle: binding.runCycle,
    scale: binding.scale || undefined,
    aliases: binding.aliases,
    flipX: binding.flip,
  }
}

function mapCostume(view: Extract<CostumeView, WorldView & { place: 'walker' | 'npc' }>): Costume {
  const { game, time } = view
  if (view.place === 'walker') {
    const base = { time, ...costumeFrame(view.place) }
    const { actor, index } = view
    const hero = game.party[index]
    const poses = walkingPoses(actor)
    if (!hero.hp) poses.unshift({ name: 'ko' })
    return { ...base, x: actor.x, y: actor.y, slots: ['walker/' + (hero.id ?? index)], poses }
  }
  return npcCostume(game, view.npc, time)
}

/** @brief 按地图演员当前朝向、行走状态和说话对象解析可调整的造型请求。不绘图，不派发标记。 */
export function npcCostume(game: Game, npc: NPC, time = 0): Costume {
  const base = { time, ...costumeFrame('npc') }
  const w = game.world
  const actor = w.agent(npc.id)
  const speaking = npc.id === w.interlocutor
  const poses = actor
    ? speaking
      ? walkingPoses({ ...actor, dir: w.npcFacing(npc) ?? actor.dir }, true)
      : walkingPoses(actor)
    : [{ name: 'idle' }]
  if (actor && !speaking) {
    const { walkPixels, runPixels } = actor
    poses.unshift(actor.walk >= 0 ? { name: actor.state, walkPixels, runPixels } : { name: actor.state })
  }
  if (speaking && !actor) poses.unshift({ name: 'speak' })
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

/** @brief 图集查询结果。可修改定位和别名副本，保持像素与帧定义只读。 */
export interface ArtMatch {
  key: string
  source: ArtSource
  binding: ArtBinding
}

interface Installation {
  priority: number
  book: ArtBook
  bounds?: Map<string, Rect>
}
const catalog = new WeakMap<GameBus, Installation[]>()

/**
 * @brief 按绘制顺序查找已安装的静态绑定。先选高优先级画册，再按给定的候选位置查找。
 * @details 不运行 plan 和绘制回调。查找仅限该游戏实例的活动作用域，卸载后自动露出下层画册。
 */
export function lookupArt(events: GameBus, slots: string | readonly string[]): ArtMatch | undefined {
  const keys = typeof slots === 'string' ? [slots] : slots
  for (const { book } of catalog.get(events) ?? []) {
    for (const key of keys) {
      const hit = book.bindings[key]
      if (!hit) continue
      const binding = copyBinding(hit)
      return { key, binding, source: { ...book.sources.find((s) => s.id === hit.source)! } }
    }
  }
}

/**
 * @brief 读取图册绑定在指定场合的占区，含图集偏移和镜像，坐标相对锚点。没有图册时返回空。
 * @details 仅测量静态绑定，不调用 plan 或绘图回调。卸载时缓存随图册释放。
 */
export function costumeBounds(
  events: GameBus,
  slot: string,
  place: Parameters<typeof costumeFrame>[0],
): Rect | undefined {
  for (const entry of catalog.get(events) ?? []) {
    if (!Object.hasOwn(entry.book.bindings, slot)) continue
    const binding = entry.book.bindings[slot],
      key = place + '/' + slot
    const cache = (entry.bounds ??= new Map<string, Rect>())
    const previous = cache.get(key)
    if (previous) return { ...previous }
    const asset = entry.book.sources.find((s) => s.id === binding.source)!.asset
    const rect = spriteBounds(asset, artStyle(costumeFrame(place), binding))
    rect.x += binding.dx ?? 0
    rect.y += binding.dy ?? 0
    cache.set(key, rect)
    return { ...rect }
  }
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
  const priority = options.priority ?? 0
  const remove = costumeLayer(scope, paint, priority)
  const installation = { priority, book }
  const events = scope.events
  const list = catalog.get(events) ?? []
  list.push(installation)
  list.sort((a, b) => b.priority - a.priority)
  catalog.set(events, list)
  return scope.own(() => {
    list.splice(list.indexOf(installation), 1)
    if (!list.length) catalog.delete(events)
    remove()
  })
}
