/** @file 每个可见物件拥有自己的监听作用域。遵守 npc:before、drop、pickup 与 checkpoint 的原有协议。 */
import { productGift } from './supplies/refs.ts'
import { reward } from './settlement.ts'
import type { Game, ObjectLife, Plugin, World } from '../../engine/index.ts'
import { styles, savePoint, storageBox, sfx } from '../../player/index.ts'
import { mountDoor } from './passage.ts'
import { districts, district, type Atlas } from './atlas.ts'
import { freeLayer } from './lens/panorama.ts'
import { planes, type Piece } from './pieces.ts'
import { itinerary } from './movement.ts'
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

function openChest(game: Game, p: Piece) {
  const w = game.world,
    mark = opened(p.id)
  if (w.has(mark)) {
    flash(w, p, '…')
    return false
  }
  const { gift, amount, chance, capacity } = p
  const { at, search } = landingAt(w, p)
  const result = game.loot.drop(
    prize(p.id),
    at,
    [
      {
        prefab: prizePrefab,
        data: { gift, amount, ...(productGift(gift) && capacity ? { capacity } : {}) },
        weight: chance,
      },
      { weight: 100 - chance },
    ],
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
    case 'storage':
      storageBox(game, { id: p.id, title: p.label ? '@' + p.id + '.label' : undefined })
      break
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
      if (
        game.loot.take(
          p.id,
          reward(p, game),
          productGift(p.gift) && p.capacity ? p.capacity : undefined,
        ) !== 'taken'
      )
        return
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
        game.loot.take(id, reward(gift, game), gift.capacity || undefined)
      },
      { target: id },
    )
    return
  }
  if (!p || p.act === 'idle' || !definition.tags?.includes('pier-piece')) return
  if (p.act === 'door') mountDoor(life, d, p)
  else if (p.act === 'talk' || p.act === 'shop')
    scope.on('dialogue:end', () => pulse(life.world, p), { target: id })
  else
    scope.on(
      'npc:interact',
      ({
        data: {
          npc: { x, y },
        },
      }) => use(game, { ...p, x, y }),
      { target: id },
    )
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
      api.forRooms(({ world, room, reason }, scope) => {
        if (reason === 'restore') return
        const page = district(d, room.id)
        if (!page?.paths?.length) return
        for (const p of page.pieces ?? []) {
          if (scope.disposed) break
          if (!p.motion?.path) continue
          const a = world.agent(p.id)
          if (!a || a.journey) continue
          const path = page.paths.find((v) => v.id === p.motion?.path)
          if (path) world.orderNpc(p.id, itinerary(path))
        }
      }, -50)
      api.forRooms(({ room }, scope) => {
        const objects = catalog.get(room.id)
        if (!objects) return
        listenReceipts(api.game, scope)
        if (
          !Array.from(objects.values()).some(
            (p) =>
              p.scroll !== undefined ||
              p.plane !== undefined ||
              p.opacity !== undefined ||
              p.offset !== undefined ||
              p.dim !== undefined,
          )
        )
          return
        styles.depth.patch(
          scope,
          (base, view) => {
            if (view.kind !== 'npc') return base
            const p = objects.get(view.npc.id)
            if (!p) return base
            const plane = planes.indexOf(p.plane ?? 'feet') - 1
            const dim = p.dim ?? (plane === 0 && !(p.scroll && freeLayer(p)))
            return {
              ...base,
              plane,
              y: base.y + (p.offset ?? 0),
              alpha: ((p.opacity ?? 100) / 100) * (dim ? base.alpha : 1),
            }
          },
          -10,
        )
      })
      api.forObjects((life) => {
        const objects = catalog.get(life.room)
        if (objects) bind(api.game, life, d, objects.get(life.id))
      })
    },
  }
}
