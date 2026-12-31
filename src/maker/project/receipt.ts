/** @file 物件反馈依附当前房间。短暂飘字只按世界逻辑步推进，暂停时不会消耗。 */
import type { Game, GameScope, NPC, Point, Reward, World } from '../../engine/index.ts'
import { outlined, type FixturePose, type Ink } from '../../kit/index.ts'
import { sfx } from '../../player/index.ts'

type Caption = Point & { text: string; color: string; age: number }
const captions = new WeakMap<World, Caption[]>()
const changes = new WeakMap<World, Map<string, number>>()

/** @brief 进度只记开关位置。切换过程不进入存档，读档显示稳定帧。 */
export function fixturePose(w: World, npc: NPC): FixturePose {
  const data = npc.data
  if (data && typeof data === 'object' && 'active' in data && typeof data.active === 'boolean')
    return { active: data.active }
  if (
    !data ||
    typeof data !== 'object' ||
    !('signal' in data) ||
    typeof data.signal !== 'string' ||
    !data.signal
  )
    return {}
  const key = data.signal
  return {
    active: w.has(key) !== ('invert' in data && data.invert === true),
    changed: changes.get(w)?.get(key),
  }
}

export function flash(w: World, at: Point, text: string, color = '#92ffe2') {
  const list = captions.get(w)
  if (!list) return
  if (list.length >= 4) list.shift()
  list.push({ x: at.x, y: at.y - 54, text, color, age: 0 })
}
function note(game: Game, reward: Reward) {
  const parts: string[] = []
  if (reward.gold) parts.push('+' + reward.gold + ' G')
  if (reward.item !== undefined)
    parts.push('+' + (reward.count ?? 1) + ' ' + game.i18n.resolve(game.bag[reward.item].name))
  if (reward.gear !== undefined)
    parts.push('+' + (reward.count ?? 1) + ' ' + game.i18n.resolve(game.project.gear![reward.gear].name))
  if (reward.heal) parts.push('HP ↑')
  return parts.join(' · ') || '✓'
}

/** @brief 拾取后读取实际到账的奖励，包括第三方插件改写的部分。 */
export function listenReceipts(game: Game, scope: GameScope) {
  const { world } = game
  const rows: Caption[] = []
  captions.set(world, rows)
  const timers = new Map<string, number>()
  changes.set(world, timers)
  scope.on('script:after', ({ data: { event } }) => {
    for (const key of [event.set, event.clear])
      if (key?.startsWith('pier.') || key === 'done' || key === 'safe' || key === 'quiet')
        timers.set(key, 0)
  })
  scope.own(() => {
    if (captions.get(world) === rows) captions.delete(world)
    if (changes.get(world) === timers) changes.delete(world)
  })
  scope.on('world:step', ({ data }) => {
    for (const [key, age] of timers) {
      if (age + data.dt > 0.4) timers.delete(key)
      else timers.set(key, age + data.dt)
    }
    for (let i = rows.length - 1; i >= 0; i--) if ((rows[i].age += data.dt) > 1.2) rows.splice(i, 1)
  })
  scope.on('pickup:result', ({ data }) => {
    if (!data.npc.tags?.includes('pier-piece')) return
    if (data.result === 'taken') {
      sfx(data.reward.heal ? 'heal' : 'chest')
      flash(world, data.npc, note(game, data.reward), '#ffeb72')
    } else if (data.result === 'full') {
      sfx('error')
      flash(world, data.npc, '×', '#ff8091')
    }
  })
}

export function drawReceipts(
  c: Ink,
  w: World,
  project?: (at: Point) => (Point & { scale: number }) | undefined,
) {
  const rows = captions.get(w)
  if (!rows?.length) return
  c.save()
  for (const p of rows) {
    c.globalAlpha = Math.min(1, (1.2 - p.age) * 5)
    const pixel = project?.({ x: p.x, y: p.y + 54 })
    if (project && !pixel) continue
    const y = pixel ? pixel.y - 54 * pixel.scale : p.y
    const x = Math.max(76, Math.min(692, pixel?.x ?? p.x))
    outlined(c, p.text, x, Math.max(18, Math.round(y - 18 * (1 - Math.exp(-p.age * 5)))), 21, p.color)
  }
  c.restore()
}
