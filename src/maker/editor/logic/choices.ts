/** @file 事件类型之间切换时保留仍有意义的引用。没有目标的类型不可新建。 */
import type { District } from '../../project/atlas.ts'
import type { Channel } from '../../project/signals.ts'
import { actors } from '../../project/logic/references.ts'
import type { Fact, FactKind, Order, OrderKind } from '../../project/logic/model.ts'
import type { Session } from '../state.ts'

export function actorName(s: Session, id: string) {
  if (id === '$hero') return s.tr('pin.leader')
  if (id === '$ally1') return s.tr('pin.ally')
  if (id === 'guide' || id === 'stray') return s.tr(`pin.${id}`)
  const pieces = s.page.pieces ?? []
  const index = pieces.findIndex((p) => p.id === id || p.id + '-prize' === id)
  const p = pieces[index]
  if (!p) return '× ' + id
  const name = p.label?.[s.draft.locale]?.trim() || s.tr(`act.${p.act}`)
  return index + 1 + ' · ' + name + (id === p.id ? '' : ' / ' + s.tr('trace.drop'))
}

export function canMake(page: District, type: FactKind | OrderKind) {
  if (type === 'shot' || type === 'focus') return !!page.lens?.shots.length
  if (type === 'call') return actors(page, true).length > 0
  if (type === 'patrol') return actors(page).includes('stray')
  if (type === 'tile') return !!page.map.ground
  return true
}

/** @brief 保留否定、观察者、视距和目标。新建后仍可独立选择观察者和被观察者。 */
export function makeTest(page: District, type: FactKind, old?: Fact): Fact {
  const inv = old?.not ? { not: true } : {}
  const actor = old && 'actor' in old ? old.actor : '$hero'
  const other =
    old && 'other' in old
      ? old.other
      : actor !== '$hero'
        ? '$hero'
        : (actors(page).find((a) => a === 'stray' || a === 'guide') ?? '$ally1')
  const radius = old && 'radius' in old ? old.radius : 144
  switch (type) {
    case 'area':
      return { type, ...inv, actor, box: { x: 264, y: 144, w: 240, h: 144 } }
    case 'distance':
      return { type, ...inv, actor, other, radius }
    case 'sight':
      return { type, ...inv, actor, other, radius, angle: 90 }
    case 'tile':
      return { type, ...inv, actor, tile: 'slate' }
    case 'present':
      return { type, ...inv, actor }
    case 'facing':
      return { type, ...inv, actor, dir: 'down' }
    case 'patrol':
      return { type, ...inv, actor: 'stray', state: 'chase' }
    case 'key':
      return { type, ...inv, key: 'ok', held: false }
    case 'gate':
      return { type, ...inv, key: 'A' }
    case 'stock':
      return { type, ...inv, stock: 'money', min: 1 }
    case 'always':
      return { type, ...inv }
    case 'shot':
      return { type, ...inv, shot: page.lens!.shots[0].id, settled: true }
  }
}

export function makeOrder(page: District, type: OrderKind, old?: Order, channel: Channel = 'A'): Order {
  const phase = old?.phase ?? 'enter'
  switch (type) {
    case 'wire':
      return { type, phase, channel, write: 'on' }
    case 'call':
      return { type, phase, actor: actors(page, true)[0] }
    case 'focus':
      return { type, phase, shot: page.lens!.shots[0].id, snap: false }
    case 'sound':
      return { type, phase, sound: 'notice' }
  }
}
