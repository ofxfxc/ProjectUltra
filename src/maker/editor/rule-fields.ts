/** @file 条件行和选招参数。选项只来自剧本格式限定的集合。 */
import {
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
function condition(s: Session, i: number, edit: ChangeRule) {
  const box = document.createElement('div')
  const key = document.createElement('select')
  const op = document.createElement('select')
  const remove = document.createElement('button')
  key.id = 'fact-' + i
  op.id = 'op-' + i
  remove.id = 'drop-test-' + i
  remove.textContent = '×'
  const value = numeric(s, 'value-' + i, (v, group) =>
    edit((r) => {
      r.tests[i].value = v
    }, group),
  )
  box.append(key, op, value.node, remove)
  key.onchange = () =>
    edit((r) => {
      const fact = key.value as Fact
      if (signalFact(fact) && !signalFact(r.tests[i].fact)) {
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
    ;(box.hidden ? el('rule-test') : key).focus({ preventScroll: true })
  }
  options(op, ordering, (_, j) => comparison[ordering[j]])
  el('rule-tests').append(box)
  return (test?: Check) => {
    box.hidden = !test
    if (!test) return
    const tr = s.tr
    const number = ' · ' + (i + 1)
    options(key, facts, (_, j) => {
      const name = facts[j]
      return signalFact(name) ? tr('rule.read') + ' ' + factChannel(name) : tr(`fact.${name}`)
    })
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
