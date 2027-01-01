/** @file 标注每个对手的实战文字。并列队员即使用同名招式，也按出场编号分别列出。 */
import type { Draft } from '../project/draft.ts'
import { actPhrase, statusKey } from '../project/acts.ts'
import { lineups } from '../project/lineups.ts'
import { members, foeFields, phraseKey } from '../project/members.ts'
import { moveKey } from '../project/reactions.ts'
import { captions, type Rule } from '../project/tactics.ts'
import { flags, join, write, type Cue } from './cue.ts'

function check(rule: Rule) {
  const tests = rule.tests.map(({ fact, who, ref, op, value }) => {
    const key = [who, fact, ref].filter((x) => x !== undefined).join('.')
    return key + ' ' + { gte: '≥', eq: '=', lte: '≤' }[op] + ' ' + value
  })
  return join(
    tests.join(rule.mode === 'any' ? ' | ' : ' & '),
    'priority ' + rule.priority,
    'weight ' + rule.weight,
    rule.cooldown ? 'cooldown ' + rule.cooldown : undefined,
    rule.limit ? 'max ' + rule.limit : undefined,
  )
}

/** @brief 一条规则按选招、目标提示、旁白和禁令文本分别列出。是否生效要在运行时计算。 */
export function* battleCues(d: Draft): Generator<Cue> {
  const fights = lineups(d)
  for (const g of fights)
    yield { key: g.id + '.flavor', kind: 'encounter', place: g.id, actor: g.actors.join(' + ') }
  for (const { key: actor, role } of members(d)) {
    const place = fights
      .filter((g) => g.actors.includes(actor))
      .map((g) => g.id)
      .join(' / ')
    const loc = { place, actor }
    for (const field of foeFields)
      yield {
        ...loc,
        key: phraseKey(actor, field),
        kind: field === 'moth' ? 'enemy' : field === 'taunt' ? 'taunt' : 'action',
      }
    for (const s of role.actSet?.statuses ?? [])
      yield { ...loc, kind: 'status', key: phraseKey(actor, statusKey(s.id)) }
    for (const a of role.actSet?.actions ?? []) {
      const state = a.requires
      const parent = actPhrase(actor, a.id, 'name')
      const when = join(
        flags(a),
        state && (state.absent ? '!' : '') + statusKey(state.status),
        a.cost ? 'TP ≥ ' + a.cost : undefined,
      )
      yield {
        ...loc,
        key: parent,
        kind: 'action',
        trigger: a.group?.join(' + ') || a.actor,
        when,
        effects: join(
          write(a.send),
          a.apply ? '+' + statusKey(a.apply) : undefined,
          a.dispel ? '-' + statusKey(a.dispel) : undefined,
        ),
      }
      for (const field of ['hint', 'locked', 'message'])
        yield { ...loc, parent, kind: field, key: actPhrase(actor, a.id, field) }
    }
    for (const r of role.tactics?.rules ?? []) {
      const parent = phraseKey(actor, moveKey(r.id))
      yield {
        ...loc,
        kind: 'move',
        key: parent,
        trigger: 'AI',
        when: check(r),
        effects: join(
          write(r.send),
          r.menu !== 'inherit' && 'menu → ' + r.menu,
          r.lock !== 'none' && 'lock → ' + r.lock,
        ),
      }
      for (const field of captions)
        yield { ...loc, parent, kind: field, key: phraseKey(actor, field + '-' + r.id) }
    }
  }
}
