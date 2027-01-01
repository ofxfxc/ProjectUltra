/** @file 纸面版包含全部事项与当前材料进度。打印不受筛选条件影响。 */
import { summary } from './brief.ts'
import { totals, examples } from './budget.ts'
import { quoteLine } from './costs.ts'
import { node, el } from './dom.ts'
import { list } from './plan.ts'
import { type Plan, states, rights, products } from './profile.ts'
import { checkedOn, sources } from './sources.ts'
import { groups } from './tasks.ts'

export function printView(plan: Plan) {
  const paper = el('paper')
  paper.replaceChildren(
    node('small', 'ProjectUltra　/　发行准备　·　资料核对日 ' + checkedOn),
    node('h1', [plan.name || products[plan.profile.product], plan.version].join(' ')),
    node('p', summary(plan)),
    node('p', '内容来源　' + rights[plan.profile.rights]),
    node('p', '仅供内部核对。材料状态由作者填写，不构成授权或批准。办理时请复核最新要求。'),
  )
  let prev = ''
  for (const [i, t] of list(plan.profile).entries()) {
    const entry = plan.entries[t.id]
    if (t.section !== prev) {
      paper.append(node('h2', groups[t.section]))
      prev = t.section
    }
    const card = node('article')
    card.append(
      node(
        'h3',
        String(i + 1).padStart(2, '0') + '　' + t.title + '　·　' + states[entry?.state ?? 'todo'],
      ),
      node('p', t.details),
      node('p', '留存　' + t.record),
    )
    if (entry?.note) card.append(node('p', '内部记录　' + entry.note))
    for (const id of t.links) {
      const [label, href] = sources[id]
      const a = node('a', label)
      a.href = href
      card.append(a)
    }
    paper.append(card)
  }
  if (plan.budget.length) {
    const { CNY, USD } = totals(plan.budget)
    paper.append(node('h2', '费用试算　/　所选项目合计 CNY ' + CNY + '　USD ' + USD))
    for (const q of plan.budget) {
      const card = node('article')
      const more =
        q.type === 'cn'
          ? ' · 本类每件 ' + q.items + ' 项'
          : q.type === 'us'
            ? ' · 每件 ' + q.classes + ' 类'
            : ''
      card.append(
        node('h3', examples[q.type].label + ' × ' + q.count + more + '　' + quoteLine(q)),
        node('p', examples[q.type].basis),
      )
      paper.append(card)
    }
    paper.append(node('p', '未含代理、税费、额外程序、运营和出版合作成本。以申请时实际费率为准。'))
  }
}
