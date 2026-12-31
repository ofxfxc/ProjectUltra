/** @file 事件类型之间切换时保留仍有意义的引用。没有目标的类型不可新建。 */
import { newGesture } from '../../project/logic/gesture.ts'
import { defaultName } from '../../project/logic/topics.ts'
import type { District } from '../../project/atlas.ts'
import type { Channel } from '../../project/signals.ts'
import { actors, movers, needsMotion } from '../../project/logic/references.ts'
import type { Fact, FactKind, Order, OrderKind } from '../../project/logic/model.ts'

export function canMake(page: District, type: FactKind | OrderKind) {
  if (type === 'shot' || type === 'focus') return !!page.lens?.shots.length
  if (type === 'call') return actors(page, true).length > 0
  if (needsMotion(type)) return movers(page).length > 0 && (type !== 'course' || !!page.paths?.length)
  if (type === 'tile') return !!page.map.ground
  return true
}

/** @brief 保留否定、观察者、视距和目标。新建后仍可独立选择观察者和被观察者。 */
export function makeTest(page: District, type: FactKind, old?: Fact): Fact {
  const inv = old?.not ? { not: true } : {}
  const actor = old && 'actor' in old && old.actor !== '*' ? old.actor : '$hero'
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
    case 'journey':
      return { type, ...inv, actor: mobile(page, actor), state: 'arrived' }
    case 'patrol':
      return { type, ...inv, actor: mobile(page, actor), state: 'chase' }
    case 'key':
      return { type, ...inv, key: 'ok', held: false }
    case 'gate':
      return { type, ...inv, key: 'A' }
    case 'stock':
      return { type, ...inv, stock: 'money', min: 1 }
    case 'escort':
      return { type, ...inv, state: 'arrived' }
    case 'heard':
      return {
        type,
        ...inv,
        actor: actor === '$hero' || actor === '$ally1' ? '*' : actor,
        topic: 'use.key',
        within: 0,
      }
    case 'always':
      return { type, ...inv }
    case 'shot':
      return { type, ...inv, shot: page.lens!.shots[0].id, settled: true }
  }
}

function mobile(page: District, actor?: string) {
  const rows = movers(page)
  return actor && rows.includes(actor) ? actor : rows[0]
}
export function makeOrder(page: District, type: OrderKind, old?: Order, channel: Channel = 'A'): Order {
  const phase = old?.phase ?? 'enter'
  const actor = mobile(page, old && 'actor' in old ? old.actor : undefined)
  switch (type) {
    case 'gesture':
      return { phase, ...newGesture(old && 'actor' in old ? old.actor : '$hero') }
    case 'course':
      return { type, phase, actor, path: page.paths![0].id, watch: true }
    case 'go':
      return { type, phase, actor, ...page.map.spawn, pace: 0, dir: 'keep', run: false, watch: false }
    case 'follow':
      return {
        type,
        phase,
        actor,
        other: '$hero',
        distance: 42,
        dx: 0,
        dy: 0,
        pace: 0,
        run: false,
        watch: false,
      }
    case 'steer':
      return { type, phase, actor, mode: 'pause', dir: 'keep' }
    case 'depart':
      return { type, phase, x: page.map.spawn.x, y: page.map.spawn.y, speed: 128, dir: 'keep' }
    case 'hold':
      return { type, phase, dir: 'keep' }
    case 'recall':
      return { type, phase, speed: 248 }
    case 'wire':
      return { type, phase, channel, write: 'on' }
    case 'broadcast':
      return { type, phase, actor: old && 'actor' in old ? old.actor : '$hero', name: defaultName }
    case 'call':
      return { type, phase, actor: actors(page, true)[0] }
    case 'focus':
      return { type, phase, shot: page.lens!.shots[0].id, snap: false }
    case 'sound':
      return { type, phase, sound: 'notice' }
  }
}
