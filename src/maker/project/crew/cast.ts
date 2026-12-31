/** @file 同一份角色表编译为地图队列、战斗阵容、背包对象和切换语言用的词条。 */
import { I18n, describeEffect } from '../../../engine/index.ts'
import type { Hero, Skill, Effect } from '../../../engine/index.ts'
import type { Draft } from '../draft.ts'
import type { Locale } from '../schema.ts'
import { phraseKey } from '../members.ts'
import { makeStatus, statusKey } from '../acts.ts'
import { skills } from '../tuning.ts'
import { newCrew, seats, type Crew, type CrewMember, type Spell } from './model.ts'

const memberWord = (i: number) => (i < 2 ? (i ? 'friend' : 'hero') : 'crew.' + i)
const word = (id: number) => 'crew.spell.' + id
const state = (id: number) => phraseKey('crew', statusKey(id))

/** @brief 空名称留给发行检查，试写时用稳定编号占位。 */
export function crewLines(d: Draft, locale: Locale) {
  const crew = d.crew
  if (!crew) return {}
  const out: Record<string, string> = {}
  crew.members.forEach((member, i) => {
    if (i > 1) out[memberWord(i)] = member.name?.[locale].trim() || seats[i]
  })
  for (const spell of crew.spells) {
    const id = word(spell.id)
    out[id] = spell.name[locale].trim() || '#' + spell.id
  }
  for (const s of crew.statuses) out[state(s.id)] = s.name[locale].trim() || '#' + s.id
  const tr = new I18n(locale, { [locale]: out })
  for (const spell of crew.spells)
    if (spell.hint) {
      const id = word(spell.id)
      out[id + '.hint'] =
        spell.hint[locale].trim() || describeEffect(tr, magic(crew, spell).effect) || out[id]
    }
  return out
}

function magic(crew: Crew, s: Spell): Skill {
  const effect: Effect = {}
  if (s.side === 'party') effect.ally = true
  if (s.side === 'pacify') effect.pacify = true
  if (s.all) effect.all = true
  if (s.freeze) effect.freeze = true
  if (s.cleanse) effect.cleanse = true
  for (const key of ['damage', 'mercy', 'fatigue', 'heal'] as const) if (s[key]) effect[key] = s[key]
  if (s.dispel) effect.dispel = state(s.dispel)
  if (s.apply) {
    const status = crew.statuses.find((t) => t.id === s.apply)
    if (!status) throw new RangeError('crew.statuses.' + s.apply)
    effect.status = makeStatus('crew', status)
  }
  const name = '@' + word(s.id)
  return { name, cost: s.cost, effect, ...(s.hint && { hint: name + '.hint' }) }
}

/** @brief 角色页面用百分数，游戏与练习场使用同一组小数增量。 */
export function memberBonus({ reach = 0, tp = 0, time = 0 }: CrewMember) {
  return reach || tp || time ? { reach: reach / 100, tp: tp / 100, time: time / 100 } : undefined
}

/** @brief 只编译上场区。每人有自己的学习顺序、魔法和临时效果对象。 */
export function compileCrew(d: Draft): Hero[] {
  const crew = d.crew ?? newCrew()
  return crew.members.slice(0, crew.count).map((member, i) => {
    const { hp, attack, defense } = member
    const grazeBonus = memberBonus(member)
    const list = member.support ? skills(d.tuning) : []
    for (const id of member.spells) {
      const spell = crew.spells.find((spell) => spell.id === id)
      if (!spell) throw new RangeError('crew.spells.' + id)
      list.push(magic(crew, spell))
    }
    return {
      id: seats[i],
      name: '@' + memberWord(i),
      hp,
      attack,
      ...(defense ? { defense } : {}),
      skills: list,
      ...(grazeBonus ? { grazeBonus } : {}),
    }
  })
}
