/** @file 导入行动表。先确认所有可用的效果编号，再检查条件和动作，不允许静默指向替代项。 */
import { readTransmission } from './transmission.ts'
import { readFilter } from './flags.ts'
import { seats } from './crew/model.ts'
import { integer, pick, object, valid, translated } from './schema.ts'
import {
  maxActions,
  maxActFlags,
  maxStatuses,
  participants,
  exits,
  awareness,
  effects,
  actNotes,
  actText,
  actRanges,
  statusRanges,
  type ActSet,
  type ActSpec,
  type StatusSpec,
} from './act-set.ts'

const integerId = [1, 9999] as const
function identifier(ids: Set<number>, n: unknown, key: string) {
  const id = integer(n, integerId, key)
  valid(!ids.has(id), key)
  ids.add(id)
  return id
}
function flag(n: unknown, key: string): true {
  valid(n === true, key)
  return n
}

/** @brief 战斗行动、角色法术共用相同的状态语义。各自的词典和编号互不干扰。 */
export function readStatuses(raw: unknown, label: string, states: Set<number>) {
  valid(Array.isArray(raw) && raw.length <= maxStatuses, label + '.statuses')
  return raw.map((raw, i): StatusSpec => {
    const k = label + '.statuses.' + i + '.'
    const src = object(raw, k)
    const item: StatusSpec = {
      id: identifier(states, src.id, k + 'id'),
      name: translated(src.name, actText.name, k + 'name'),
      turns: integer(src.turns, statusRanges.turns, k + 'turns'),
    }
    if (src.awareness !== undefined) item.awareness = pick(awareness, src.awareness, k + 'awareness')
    if (src.seal !== undefined) item.seal = pick(exits, src.seal, k + 'seal')
    for (const field of ['opening', 'harmful', 'pause'] as const)
      if (src[field] !== undefined) item[field] = flag(src[field], k + field)
    for (const field of ['attack', 'defense', 'shield', 'regen'] as const)
      if (src[field] !== undefined) {
        const v = integer(src[field], statusRanges[field], k + field)
        if (v) item[field] = v
      }
    return item
  })
}

/** @brief 字段、范围与编辑器共用定义。草稿允许暂时空白的名称，发行时才检查各个语种。 */
export function readActs(value: unknown, who: string): ActSet {
  const label = who + '.actSet'
  const set = object(value, label)
  valid(
    Array.isArray(set.actions) && set.actions.length > 0 && set.actions.length <= maxActions,
    label + '.actions',
  )
  const states = new Set<number>(),
    ids = new Set<number>()
  const statuses = readStatuses(set.statuses, label, states)
  function reference(value: unknown, path: string) {
    const id = integer(value, integerId, path)
    valid(states.has(id), path)
    return id
  }
  const actions = set.actions.map((raw, i): ActSpec => {
    const k = label + '.actions.' + i + '.'
    const src = object(raw, k)
    const item: ActSpec = {
      ...readFilter(src, k.slice(0, -1), maxActFlags),
      id: identifier(ids, src.id, k + 'id'),
      name: translated(src.name, actText.name, k + 'name'),
      cost: integer(src.cost, actRanges.cost, k + 'cost'),
      mercy: integer(src.mercy, actRanges.mercy, k + 'mercy'),
    }
    if (src.send !== undefined) item.send = readTransmission(src.send, k + 'send')
    if (src.actor !== undefined) item.actor = pick(participants, src.actor, k + 'actor')
    if (item.actor === 'group') {
      const group = src.group
      valid(Array.isArray(group) && group.length > 0 && group.length <= seats.length, k + 'group')
      let first = -1
      item.group = Array.from(group, (v, i) => {
        const seat = integer(v, [first + 1, seats.length - 1], k + 'group.' + i)
        first = seat
        return seat
      })
    } else valid(src.group === undefined, k + 'group')
    for (const field of ['fatigue', 'damage', 'heal'] as const)
      if (src[field] !== undefined) {
        const v = integer(src[field], actRanges[field], k + field)
        if (v) item[field] = v
      }
    for (const field of actNotes)
      if (src[field] !== undefined) item[field] = translated(src[field], actText[field], k + field)
    for (const field of effects)
      if (src[field] !== undefined) item[field] = reference(src[field], k + field)
    if (src.requires !== undefined) {
      const need = object(src.requires, k + 'requires')
      item.requires = { status: reference(need.status, k + 'requires.status') }
      if (need.absent !== undefined) item.requires.absent = flag(need.absent, k + 'requires.absent')
    }
    return item
  })
  return { statuses, actions }
}
