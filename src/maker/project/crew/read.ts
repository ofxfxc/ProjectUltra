/** @file 读取队伍与共享法术，先解析效果，再校验学习列表。战斗脚本不会从数据反序列化。 */
import { integer, object, pick, translated, valid } from '../schema.ts'
import { actRanges, actText } from '../act-set.ts'
import { textLimits } from '../limits.ts'
import { readStatuses } from '../read-acts.ts'
import {
  seats,
  schools,
  maxSpells,
  memberLimits,
  type Crew,
  type CrewMember,
  type Spell,
} from './model.ts'

/** @brief 成稿校验与编辑器共用。安抚只挑疲惫敌人，冰封必须有伤害，单独施加或驱散状态也算有效行动。 */
export function spellIssue(s: Spell) {
  const good = s.heal || s.cleanse
  const offensive = s.damage || s.mercy || s.fatigue || s.freeze
  const mix = s.apply || s.dispel
  if (s.side === 'pacify') return good || offensive || mix ? 'mixed' : undefined
  if (s.side === 'party' ? offensive : good) return 'mixed'
  if (s.freeze && !s.damage) return 'ice'
  if (!good && !offensive && !mix) return 'empty'
}

function readSpell(raw: unknown, index: number, seen: Set<number>, states: Set<number>) {
  const label = 'crew.spells.' + index + '.'
  const o = object(raw, label)
  const id = integer(o.id, [1, 9999], label + 'id')
  valid(!seen.has(id), label + 'id')
  seen.add(id)
  const s: Spell = {
    id,
    name: translated(o.name, actText.name, label + 'name'),
    side: pick(schools, o.side, label + 'side'),
    cost: integer(o.cost, actRanges.cost, label + 'cost'),
  }
  if (o.hint !== undefined) s.hint = translated(o.hint, actText.hint, label + 'hint')
  for (const key of ['all', 'cleanse', 'freeze'] as const)
    if (o[key] !== undefined) {
      valid(o[key] === true, label + key)
      s[key] = true
    }
  for (const key of ['damage', 'mercy', 'fatigue', 'heal'] as const)
    if (o[key] !== undefined) {
      const amount = integer(o[key], actRanges[key], label + key)
      if (amount) s[key] = amount
    }
  for (const key of ['apply', 'dispel'] as const)
    if (o[key] !== undefined) {
      const ref = integer(o[key], [1, 9999], label + key)
      valid(states.has(ref), label + key)
      s[key] = ref
    }
  const issue = spellIssue(s)
  valid(!issue, label + (issue ?? 'effect'))
  return s
}

function readMember(raw: unknown, i: number, known: Set<number>) {
  const label = 'crew.members.' + i + '.'
  const o = object(raw, label)
  valid(Array.isArray(o.spells) && o.spells.length <= maxSpells, label + 'spells')
  const used = new Set<number>()
  const m: CrewMember = {
    hp: integer(o.hp, memberLimits.hp, label + 'hp'),
    attack: integer(o.attack, memberLimits.attack, label + 'attack'),
    defense: integer(o.defense, memberLimits.defense, label + 'defense'),
    spells: o.spells.map((n, j) => {
      const key = label + 'spells.' + j
      const id = integer(n, [1, 9999], key)
      valid(known.has(id) && !used.has(id), key)
      used.add(id)
      return id
    }),
  }
  if (i > 1) m.name = translated(o.name, textLimits.hero, label + 'name')
  if (o.support !== undefined) {
    valid(o.support === true, label + 'support')
    m.support = true
  }
  for (const k of ['tp', 'time', 'reach'] as const)
    if (o[k] !== undefined) {
      const percent = integer(o[k], memberLimits[k], label + k)
      if (percent) m[k] = percent
    }
  return m
}

export function readCrew(value: unknown): Crew {
  const o = object(value, 'crew')
  const states = new Set<number>(),
    known = new Set<number>()
  const statuses = readStatuses(o.statuses, 'crew', states)
  valid(!statuses.some((s) => s.opening), 'crew.statuses.opening')
  valid(Array.isArray(o.spells) && o.spells.length <= maxSpells, 'crew.spells')
  const spells = o.spells.map((s, i) => readSpell(s, i, known, states))
  const count = integer(o.count, [1, seats.length], 'crew.count')
  valid(
    Array.isArray(o.members) && o.members.length >= count && o.members.length <= seats.length,
    'crew.members',
  )
  const members = o.members.map((m, i) => readMember(m, i, known))
  return { count, members, spells, statuses }
}
