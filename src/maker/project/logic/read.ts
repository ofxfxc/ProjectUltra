/** @file 独立校验房间事件。只解码数据，不执行导入剧本中的脚本。 */
import { seats } from '../crew/model.ts'
import { readTrade } from './receipts.ts'
import { readQuantity, readCargo } from './cargo.ts'
import { readGesture } from './gesture.ts'
import { readMotionAction } from './motion.ts'
import { journeyStates } from '../movement.ts'
import { messageName, isTopic } from './topics.ts'
import { gardenTiles } from '../../../kit/index.ts'
import { object, valid, pick, integer, readActor as actor } from '../schema.ts'
import { channels, writes } from '../signals.ts'
import { patchKeys } from '../ground.ts'
import { facings } from '../route.ts'
import {
  checks,
  orders,
  states,
  escortStates,
  escortSpeed,
  stocks,
  sounds,
  keys,
  comparisons,
  phases,
  limits,
  type RoomRule,
  type Fact,
  type Order,
} from './model.ts'

function list(value: unknown, n: number, path: string) {
  valid(Array.isArray(value) && value.length >= 1 && value.length <= n, path)
  return value
}
function bool(value: unknown, path: string) {
  valid(typeof value === 'boolean', path)
  return value
}
function id(value: unknown, path: string) {
  valid(typeof value === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(value), path)
  return value
}
function box(raw: unknown, at: string) {
  const r = object(raw, at)
  const x = integer(r.x, [0, 767], at + '.x')
  const y = integer(r.y, [0, 431], at + '.y')
  return { x, y, w: integer(r.w, [1, 768 - x], at + '.w'), h: integer(r.h, [1, 432 - y], at + '.h') }
}
function fact(raw: unknown, path: string): Fact {
  const r = object(raw, path)
  const type = pick(checks, r.type, path + '.type')
  const inverse = r.not === undefined ? {} : { not: bool(r.not, path + '.not') }
  switch (type) {
    case 'trade':
      return { ...readTrade(r, path, limits.ms), ...inverse }
    case 'quantity':
      return { ...readQuantity(r, path), ...inverse }
    case 'heard': {
      const topic =
        typeof r.topic === 'string' && r.topic.length <= 132 ? r.topic.normalize('NFC') : r.topic
      valid(isTopic(topic), path + '.topic')
      return {
        type,
        ...inverse,
        actor: r.actor === '*' ? '*' : actor(r.actor, path + '.actor'),
        topic,
        within: integer(r.within, [0, limits.ms], path + '.within'),
      }
    }
    case 'escort':
      return {
        type,
        ...inverse,
        ...companion(r, path),
        state: pick(escortStates, r.state, path + '.state'),
      }
    case 'always':
      return { type, ...inverse }
    case 'shot':
      return {
        type,
        ...inverse,
        shot: id(r.shot, path + '.shot'),
        settled: bool(r.settled, path + '.settled'),
      }
    case 'gate':
      return { type, ...inverse, key: pick(patchKeys, r.key, path + '.key') }
    case 'key':
      return {
        type,
        ...inverse,
        key: pick(keys, r.key, path + '.key'),
        held: bool(r.held, path + '.held'),
      }
    case 'stock':
      return {
        type,
        ...inverse,
        stock: pick(stocks, r.stock, path + '.stock'),
        ...(r.stock === 'ally' ? companion(r, path) : {}),
        min: integer(r.min, [0, limits.count], path + '.min'),
      }
  }
  const base = { ...inverse, actor: actor(r.actor, path + '.actor') }
  switch (type) {
    case 'area':
      return { type, ...base, box: box(r.box, path + '.box') }
    case 'tile':
      return { type, ...base, tile: pick(gardenTiles, r.tile, path + '.tile') }
    case 'journey':
      return { type, ...base, state: pick(journeyStates, r.state, path + '.state') }
    case 'patrol':
      return { type, ...base, state: pick(states, r.state, path + '.state') }
    case 'facing':
      return { type, ...base, dir: pick(facings, r.dir, path + '.dir') }
    case 'present':
      return { type, ...base }
    case 'distance':
    case 'sight': {
      const other = actor(r.other, path + '.other')
      const radius = integer(r.radius, [0, limits.radius], path + '.radius')
      return type === 'distance'
        ? { type, ...base, other, radius }
        : { type, ...base, other, radius, angle: integer(r.angle, [1, 360], path + '.angle') }
    }
  }
}
/** @brief 从插件或剧本读入单次动作。只拾取支持的字段。 */
export function readOrder(raw: unknown, path: string): Order {
  const r = object(raw, path)
  const order = operation(r, path)
  for (const key of ['onDone', 'onFail'] as const) {
    if (r[key] === undefined) continue
    const name = messageName(r[key])
    valid(!!name, path + '.' + key)
    order[key] = name
  }
  return order
}
function operation(r: ReturnType<typeof object>, path: string): Order {
  const phase = pick(phases, r.phase, path + '.phase')
  const type = pick(orders, r.type, path + '.type')
  switch (type) {
    case 'equip':
    case 'unequip':
    case 'transfer':
    case 'exchange':
      return { phase, ...readCargo(type, r, path) }
    case 'gesture':
      return { phase, ...readGesture(r, path) }
    case 'course':
    case 'go':
    case 'follow':
    case 'steer':
      return { phase, ...readMotionAction(type, r, path) }
    case 'broadcast': {
      const name = messageName(r.name)
      valid(!!name, path + '.name')
      return { type, phase, name, actor: actor(r.actor, path + '.actor') }
    }
    case 'hold':
    case 'depart': {
      const dir = r.dir === 'keep' ? 'keep' : pick(facings, r.dir, path + '.dir')
      if (type === 'hold') return { type, phase, dir, ...companion(r, path) }
      return {
        type,
        phase,
        dir,
        ...companion(r, path),
        speed: integer(r.speed, escortSpeed, path + '.speed'),
        x: integer(r.x, [0, 768], path + '.x'),
        y: integer(r.y, [0, 432], path + '.y'),
      }
    }
    case 'recall':
      return {
        type,
        phase,
        ...companion(r, path),
        speed: integer(r.speed, escortSpeed, path + '.speed'),
      }
    case 'wire':
      return {
        type,
        phase,
        channel: pick(channels, r.channel, path + '.channel'),
        write: pick(writes, r.write, path + '.write'),
      }
    case 'call':
      return { type, phase, actor: actor(r.actor, path + '.actor', true) }
    case 'focus':
      return { type, phase, shot: id(r.shot, path + '.shot'), snap: bool(r.snap, path + '.snap') }
    case 'sound':
      return { type, phase, sound: pick(sounds, r.sound, path + '.sound') }
  }
}
export function readRules(value: unknown): RoomRule[] {
  const used = new Set<string>()
  return Array.from(list(value, limits.rules, 'logic'), (raw, n) => {
    const path = 'logic.' + n,
      r = object(raw, path)
    const key = id(r.id, path + '.id')
    valid(!used.has(key), path + '.id')
    used.add(key)
    const title = r.title
    valid(
      typeof title === 'string' && title.length <= limits.title && !/[\r\n]/.test(title),
      path + '.title',
    )
    const ms = (field: string) => integer(r[field], [0, limits.ms], path + '.' + field)
    const period = ms('period')
    const actions = Array.from(list(r.actions, limits.orders, path + '.actions'), (o, i) =>
      readOrder(o, path + '.actions.' + i),
    )
    valid(
      period >= limits.period || (!period && actions.every((a) => a.phase !== 'pulse')),
      path + '.period',
    )
    return {
      id: key,
      title,
      enabled: bool(r.enabled, path + '.enabled'),
      match: pick(comparisons, r.match, path + '.match'),
      rise: ms('rise'),
      fall: ms('fall'),
      period,
      chance: integer(r.chance, [0, 100], path + '.chance'),
      once: bool(r.once, path + '.once'),
      tests: Array.from(list(r.tests, limits.checks, path + '.tests'), (t, i) =>
        fact(t, path + '.tests.' + i),
      ),
      actions,
    }
  })
}

/** @brief 跟随者从第一位开始编号。旧剧本没有这一项，默认为第一位。 */
function companion(r: Record<string, unknown>, path: string) {
  if (r.ally === undefined) return {}
  const ally = integer(r.ally, [1, seats.length - 1], path + '.ally')
  return ally === 1 ? {} : { ally }
}
