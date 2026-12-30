/** @file 每个可见物件拥有自己的监听作用域。遵守 npc:before、drop、pickup 与 checkpoint 的原有协议。 */
import type { Game, ObjectLife, Plugin, Reward, World } from '../../engine/index.ts'
import { savePoint, sfx } from '../../player/index.ts'
import { mountDoor } from './passage.ts'
import { districts, type Atlas } from './atlas.ts'
import type { Piece } from './pieces.ts'
import { landingAt } from './landing.ts'
import { send } from './signals.ts'
import { activeLight, opened, prize, readPrize } from './fixtures.ts'
import { flash, listenReceipts } from './receipt.ts'

export const prizePrefab = 'pier-prize'

function pulse(w: World, p: Piece) {
  if (p.write === 'none') return
  const on = send(w, p.channel, p.write)
  if (p.act === 'switch') {
    sfx('door')
    flash(w, p, p.channel + (on ? ' ✦' : ' ·'))
  }
}

function reward(p: Pick<Piece, 'gift' | 'amount'>): Reward {
  if (p.gift === 'tea') return { item: 0, count: p.amount }
  if (p.gift === 'heal') return { heal: true }
  return { gold: p.amount }
}

function openChest(game: Game, p: Piece) {
  const w = game.world,
    mark = opened(p.id)
  if (w.has(mark)) {
    flash(w, p, '…')
    return false
  }
  const { gift, amount, chance } = p
  const { at, search } = landingAt(w, p)
  const result = game.loot.drop(
    prize(p.id),
    at,
    [{ prefab: prizePrefab, data: { gift, amount }, weight: chance }, { weight: 100 - chance }],
    search,
  )
  // 取消或位置被堵住时允许再尝试。抽到空的也必须记录已开。
  if (result !== 'spawned' && result !== 'empty') return false
  w.record({ set: mark })
  sfx('chest')
  if (result === 'empty') flash(w, p, '…')
  return true
}

function use(game: Game, p: Piece) {
  const w = game.world
  switch (p.act) {
    case 'save':
      savePoint(game, {
        id: p.id,
        title: '@' + p.id,
        start: () => {
          game.award({ heal: true })
          if (p.write === 'none' && !w.has(activeLight(p.id))) w.record({ set: activeLight(p.id) })
          pulse(w, p)
        },
      })
      return
    case 'take':
      if (game.loot.take(p.id, reward(p)) !== 'taken') return
      break
    case 'drop':
      if (!openChest(game, p)) return
      break
  }
  pulse(w, p)
}

function bind(game: Game, life: ObjectLife, d: Atlas, p?: Piece) {
  const { id, scope, definition } = life
  if (definition.prefab === prizePrefab) {
    const gift = readPrize(definition.data)
    scope.on(
      'npc:interact',
      () => {
        game.loot.take(id, reward(gift))
      },
      { target: id },
    )
    return
  }
  if (!p || p.act === 'idle' || !definition.tags?.includes('pier-piece')) return
  if (p.act === 'door') mountDoor(life, d, p)
  else if (p.act === 'talk') scope.on('dialogue:end', () => pulse(life.world, p), { target: id })
  else scope.on('npc:interact', () => use(game, p), { target: id })
}

/** @brief 进入和离开房间、领取、隐藏、恢复存档时由引擎自动重绑实际可见的实例。 */
export function scenePieces(d: Atlas): Plugin {
  const catalog = new Map(
    districts(d).map(([id, page]) => [id, new Map(page.pieces?.map((p) => [p.id, p]))]),
  )
  return {
    id: 'pier/objects',
    api: 1,
    setup(api) {
      api.forRooms(({ room }, scope) => {
        if (catalog.has(room.id)) listenReceipts(api.game, scope)
      })
      api.forObjects((life) => {
        const objects = catalog.get(life.room)
        if (objects) bind(api.game, life, d, objects.get(life.id))
      })
    },
  }
}
