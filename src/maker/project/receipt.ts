/** @file 物件反馈依附当前房间。短暂飘字只按世界逻辑步推进，暂停时不会消耗。 */
import type { Game, GameScope, Point, Reward, World } from '../../engine/index.ts'
import { outlined, type Ink } from '../../kit/index.ts'
import { sfx } from '../../player/index.ts'

type Caption = Point & { text: string; color: string; age: number }
const captions = new WeakMap<World, Caption[]>()

export function flash(w: World, at: Point, text: string, color = '#92ffe2') {
  const list = captions.get(w)
  if (!list) return
  if (list.length >= 4) list.shift()
  list.push({ x: Math.max(76, Math.min(692, at.x)), y: at.y - 56, text, color, age: 0 })
}
function note(game: Game, reward: Reward) {
  const parts: string[] = []
  if (reward.gold) parts.push('+' + reward.gold + ' G')
  if (reward.item !== undefined)
    parts.push('+' + (reward.count ?? 1) + ' ' + game.i18n.resolve(game.bag[reward.item].name))
  if (reward.heal) parts.push('HP ↑')
  return parts.join(' · ') || '✓'
}

/** @brief 拾取后读取实际到账的奖励，包括第三方插件改写的部分。 */
export function listenReceipts(game: Game, scope: GameScope) {
  const { world } = game
  const rows: Caption[] = []
  captions.set(world, rows)
  scope.own(() => {
    if (captions.get(world) === rows) captions.delete(world)
  })
  scope.on('world:step', ({ data }) => {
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

export function drawReceipts(c: Ink, w: World) {
  const rows = captions.get(w)
  if (!rows?.length) return
  c.save()
  for (const p of rows) {
    c.globalAlpha = Math.min(1, (1.2 - p.age) * 5)
    outlined(c, p.text, p.x, Math.round(p.y - 20 * (1 - Math.exp(-p.age * 5))), 21, p.color)
  }
  c.restore()
}
