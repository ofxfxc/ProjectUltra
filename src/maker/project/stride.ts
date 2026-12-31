/** @file 只在逻辑步跨过脚步标记时通知。绘制、暂停、缓存命中和编辑器预览都不修改剧情。 */
import { actorForSeat, seats } from './crew/model.ts'
import type { ArtBinding, ArtBook, SpriteAsset } from '../../author/index.ts'
import type { Actor, Game, GameScope, World, WorldInput } from '../../engine/index.ts'
import { walkingPoses, sampleSprite, spriteCues } from '../../player/index.ts'

type Body = Readonly<Actor> & { state?: string }
interface Walker {
  slot: string
  source: string
  binding: ArtBinding
  asset: SpriteAsset
  read: () => Body | undefined
}

/** @brief 尽量映射到房间条件能选到的实例。脚本自建的轨道仍可用「任意对象」匹配。 */
export function markerOwner(track: string) {
  if (track.startsWith('pier/gesture/')) return track.slice('pier/gesture/'.length)
  const slot = track.replace(/^pier\/(room|battle)\//, '')
  if (slot.startsWith('npc/')) return slot.slice(4)
  if (slot.startsWith('portrait/')) {
    const face = slot.slice(9)
    return /^[0-5]$/.test(face) ? actorForSeat(Number(face)) : face
  }
  const id = slot.replace(/^(walker|party|card|trail|bag)\//, '')
  if (id !== slot) {
    const i = seats.findIndex((seat) => seat === id)
    if (i >= 0) return actorForSeat(i)
  }
  return slot
}

function sample(row: Walker) {
  const actor = row.read()
  if (!actor || actor.walk < 0 || actor.walkPixels === undefined || actor.runPixels === undefined) return
  const { asset, binding } = row
  const poses = walkingPoses(actor)
  if (actor.state)
    poses.unshift({ name: actor.state, walkPixels: actor.walkPixels, runPixels: actor.runPixels })
  return sampleSprite(asset, poses, 0, {
    walkCycle: binding.walkCycle,
    runCycle: binding.runCycle,
    aliases: binding.aliases,
  })
}

/** @brief 以当前步的起终路程作区间。进房间和读档时不会补发上一步的标记。 */
export function strideSignals(
  game: Game,
  world: World,
  scope: GameScope,
  book: ArtBook,
  covered: (slot: string) => boolean,
) {
  const actors: Walker[] = []
  const add = (slot: string, read: Walker['read']) => {
    const binding = book.bindings[slot]
    if (!binding?.walkCycle) return
    const asset = book.sources.find((row) => row.id === binding.source)?.asset
    if (!asset || !Object.values(asset.clips).some((c) => c.frames.some((f) => f.cue))) return
    actors.push({ slot, source: markerOwner(slot), asset, binding, read })
  }
  game.party.forEach((hero, i) =>
    add('walker/' + (hero.id ?? i), () => {
      if (!game.party[i]?.hp) return
      return i === 0 ? world.hero : world.followers[i - 1]
    }),
  )
  for (const slot of Object.keys(book.bindings)) {
    if (!slot.startsWith('npc/')) continue
    const id = slot.slice(4)
    add(slot, () => (world.interlocutor !== id ? world.agent(id) : undefined))
  }
  if (!actors.length) return
  const start = new WeakMap<WorldInput, (number | undefined)[]>()
  scope.on('world:input', ({ data }) => {
    if (data.world !== world || !scope.events.wants('user:pier.stride')) return
    start.set(
      data,
      actors.map((a) => sample(a)?.turns),
    )
  })
  scope.on(
    'world:step',
    ({ data }) => {
      const before = start.get(data)
      if (!before) return
      start.delete(data)
      for (const [i, row] of actors.entries()) {
        if (scope.disposed) break
        if (covered(row.slot)) continue
        const pick = sample(row)
        if (pick?.turns === undefined) continue
        const prev = before[i]
        const from = prev !== undefined && prev <= pick.turns ? prev : undefined
        for (const mark of spriteCues(row.asset, pick, from)) {
          if (scope.disposed) return
          scope.emit('user:pier.stride', { ...mark, slot: row.slot }, row.source)
        }
      }
    },
    { priority: 10 },
  )
}
