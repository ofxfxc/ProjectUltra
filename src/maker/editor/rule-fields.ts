/** @file 条件行和选招参数。选项只来自剧本格式限定的集合。 */
import { findRole, members } from '../project/members.ts'
import {
  individual,
  bounds,
  checks,
  signalFact,
  factChannel,
  maxTests,
  ordering,
  type Check,
  type Fact,
  type Rule,
} from '../project/tactics.ts'
import { el, hint, options, setText } from './dom.ts'
import { numeric } from './numeric.ts'
import type { Session } from './state.ts'

export type ChangeRule = (fn: (rule: Rule) => void, group?: string) => void
const facts = Object.keys(checks) as Fact[]
const comparison = { eq: '=', gte: '≥', lte: '≤' }

/** @brief 只创建一次。改变其他行时，保留当前输入框的焦点。 */
export function condition(
  s: Session,
  i: number,
  edit: (fn: (row: Pick<Rule, 'tests'>) => void, group?: string) => void,
  context?: 'music' | 'scene',
) {
  const mix = !!context
  const suffix = (context ? context + '-' : '') + i
  const box = document.createElement('div')
  const key = document.createElement('select')
  const op = document.createElement('select')
  const who = document.createElement('select')
  const ref = document.createElement('select')
  ref.id = 'ref-' + suffix
  ref.onchange = () =>
    edit((r) => {
      if (ref.value) r.tests[i].ref = Number(ref.value)
      else delete r.tests[i].ref
    })
  who.id = 'who-' + suffix
  who.onchange = () =>
    edit((r) => {
      delete r.tests[i].ref
      if (who.value) r.tests[i].who = who.value
      else delete r.tests[i].who
    })
  const remove = document.createElement('button')
  key.id = 'fact-' + suffix
  op.id = 'op-' + suffix
  remove.id = 'drop-test-' + suffix
  remove.textContent = '×'
  const value = numeric(s, 'value-' + suffix, (v, group) =>
    edit((r) => {
      r.tests[i].value = v
    }, group),
  )
  box.append(key, op, value.node, remove, who, ref)
  key.onchange = () =>
    edit((r) => {
      const fact = key.value as Fact
      if (fact !== r.tests[i].fact) delete r.tests[i].ref
      if (!individual(fact)) delete r.tests[i].who
      if (checks[fact][1] === 1 && checks[r.tests[i].fact][1] !== 1) {
        r.tests[i].op = 'eq'
        r.tests[i].value = 1
      }
      r.tests[i].fact = fact
      const [min, max] = checks[fact]
      r.tests[i].value = Math.max(min, Math.min(max, r.tests[i].value))
    })
  op.onchange = () =>
    edit((r) => {
      r.tests[i].op = op.value as Check['op']
    })
  remove.onclick = () => {
    edit((r) => r.tests.splice(i, 1))
    ;(box.hidden ? el(context ? context + '-add' : 'rule-test') : key).focus({ preventScroll: true })
  }
  options(op, ordering, (_, j) => comparison[ordering[j]])
  el((context ?? 'rule') + '-tests').append(box)
  return (test?: Check) => {
    box.hidden = !test
    if (!test) return
    const tr = s.tr
    const number = ' · ' + (i + 1)
    options(key, facts, (_, j) => {
      const name = facts[j]
      return signalFact(name) ? tr('rule.read') + ' ' + s.channel(factChannel(name)) : tr(`fact.${name}`)
    })
    who.hidden = !individual(test.fact) || !s.draft.foes?.length
    if (!who.hidden) {
      const cast = members(s.draft)
      options(who, ['', ...cast.map((a) => a.key)], (_, j) => {
        if (!j) return tr(mix ? 'music.front' : 'cast.self')
        const row = cast[j - 1]
        return tr('cast.subject') + ' · ' + j + ' · ' + (row.role.lines[s.draft.locale].moth || '—')
      })
      who.value = test.who ?? ''
      hint(who, tr('cast.subject') + number)
    }
    const isStatus = test.fact === 'status'
    const set = mix ? undefined : findRole(s.draft, test.who ?? s.foe)?.actSet
    const rows = isStatus ? set?.statuses : test.fact === 'performed' ? set?.actions : undefined
    ref.hidden = !rows?.length
    if (rows?.length) {
      options(ref, ['', ...rows.map((item) => String(item.id))], (_, j) => {
        if (!j) return tr(isStatus ? 'rule.anyStatus' : 'rule.anyAction')
        const row = rows[j - 1]
        return row.id + ' · ' + (row.name[s.draft.locale].trim() || '—')
      })
      ref.value = test.ref ? String(test.ref) : ''
      hint(ref, tr(isStatus ? 'actBook.status' : 'actBook.action') + number)
    }
    key.value = test.fact
    op.value = test.op
    value.draw(test.value, checks[test.fact])
    hint(key, tr('rule.fact') + number)
    hint(op, tr('rule.op') + number)
    value.node.setAttribute('aria-label', tr('rule.value') + number + ' · ' + value.node.title)
    hint(remove, tr('rule.drop') + number)
  }
}

function setting(s: Session, id: keyof typeof bounds, edit: ChangeRule) {
  const box = document.createElement('label')
  const title = document.createElement('span')
  const value = numeric(s, 'rule-' + id, (n, group) =>
    edit((r) => {
      r[id] = n
    }, group),
  )
  box.append(title, value.node)
  el('rule-weights').append(box)
  return (rule: Rule) => {
    setText(title, s.tr(`rule.${id}`))
    value.draw(rule[id], bounds[id])
  }
}

/** @brief 条件上限与导入器同步。 */
export function ruleFields(s: Session, edit: ChangeRule) {
  const tests = Array.from({ length: maxTests }, (_, i) => condition(s, i, edit))
  const numbers = (Object.keys(bounds) as (keyof typeof bounds)[]).map((key) => setting(s, key, edit))
  return (rule: Rule) => {
    tests.forEach((show, i) => show(rule.tests[i]))
    for (const show of numbers) show(rule)
  }
}
