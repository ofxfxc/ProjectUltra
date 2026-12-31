/** @file 每个条件、动作单独编辑。改类型才重建字段，常规参数修改仅刷新预演。 */
import { seatCount } from '../../project/crew/model.ts'
import { checks, orders, phases, limits, type Order, type Fact } from '../../project/logic/model.ts'
import type { Session } from '../state.ts'
import { el } from '../dom.ts'
import { Controls, keycap, part } from './controls.ts'
import type { RuleBook } from './book.ts'
import { canMake, makeTest, makeOrder } from './choices.ts'
import { messageField } from './topics.ts'
import { parameters } from './arguments.ts'

type Section = 'tests' | 'actions'
export interface Refresh {
  readonly assumed: Map<number, number>
  /** @brief 只更新测试数据、标记和历史按钮。 */
  preview: () => void
  /** @brief 条件结构变化时更新字段，并将键盘焦点还给原控件。 */
  form: (focus?: string) => void
  /** @brief 在左侧显示一个条件的可视范围。 */
  inspect: (i: number, draw?: boolean) => void
  mark: (i: number) => void
  perform: (i: number, n?: number) => void
}

function row(s: Session, b: RuleBook, ui: Refresh, item: Order | Fact, i: number) {
  const action = 'phase' in item
  const section: Section = action ? 'actions' : 'tests'
  const index = (i + 1).toString().padStart(2, '0')
  const { tr } = s
  const page = { ...s.page, supplies: s.draft.supplies }
  const prefix = 'logic-' + (action ? 'action-' : 'test-') + i
  const host = part('div', 'logic-row')
  host.id = prefix
  const box = part('div', 'logic-settings')
  const top = part('div', 'logic-row-head')
  const group = part('div', 'logic-order')
  const fields = new Controls(box, prefix, () => b.split())
  const count = b.rule![section].length
  function arrange(step: -1 | 0 | 1) {
    if (!b.arrange(section, i, step)) return
    if (!action) ui.inspect(Math.min(i + step, b.rule!.tests.length - 1))
    const pos = Math.min(i + step, b.rule![section].length - 1)
    ui.form('logic-' + (action ? 'action-' : 'test-') + pos + '-type')
  }
  const earlier = keycap('↑', tr('lens.left'), () => arrange(-1), !i)
  const later = keycap('↓', tr('lens.right'), () => arrange(1), i === count - 1)
  const remove = keycap('×', tr('lens.delete'), () => arrange(0), count === 1)
  earlier.id = prefix + '-up'
  later.id = prefix + '-down'
  remove.id = prefix + '-remove'
  group.append(earlier, later, remove)
  const title = new Controls(top, prefix, () => b.split())
  if ('phase' in item) {
    top.append(part('b', 'logic-badge', index))
    title.select(
      'phase',
      tr('logic.phase'),
      phases,
      item.phase,
      (v) => tr(`logic.${v}`),
      (phase) => {
        b.edit((r) => (r.actions[i].phase = phase))
        ui.form()
      },
    )
    title.select(
      'type',
      tr('logic.operation'),
      orders,
      item.type,
      (v) => tr(`logic.${v}`),
      (type) => {
        b.edit((r) => (r.actions[i] = makeOrder(page, type, r.actions[i])))
        ui.form()
      },
      'logic-ref',
      (v) => canMake(page, v, seatCount(s.draft)),
    )
  } else {
    const inspect = keycap(index, tr('logic.preview') + ' ' + index, () =>
      ui.inspect(i, item.type === 'area'),
    )
    inspect.id = prefix + '-inspect'
    inspect.className = 'logic-badge'
    top.append(inspect)
    title.select(
      'type',
      tr('logic.type'),
      checks,
      item.type,
      (v) => tr(`logic.${v}`),
      (type) => {
        b.edit((r) => (r.tests[i] = makeTest(page, type, r.tests[i], seatCount(s.draft))))
        ui.inspect(i, type === 'area')
        ui.form()
      },
      'logic-ref',
      (v) => canMake(page, v, seatCount(s.draft)),
    )
    title.tick('not', tr('logic.not'), !!item.not, (v) => {
      b.edit((r) => {
        if (v) r.tests[i].not = true
        else delete r.tests[i].not
      })
      ui.preview()
    })
    const badge = part('output', 'logic-result')
    badge.id = prefix + '-result'
    top.append(badge)
    host.addEventListener('focusin', (e) => {
      if (e.target !== inspect) ui.inspect(i)
    })
  }
  top.append(group)
  parameters(
    fields,
    s,
    item,
    (data, group, focus) => {
      b.edit((r) => Object.assign(r[section][i], data), group)
      if (focus) return ui.form(focus)
      if ('stock' in data) return ui.form()
      if (!action && 'actor' in data) ui.inspect(i, false)
      ui.preview()
    },
    b.rows,
  )
  if (item.type === 'gesture') {
    const group = part('div', 'logic-motion')
    const label = tr('gesture.preview')
    const play = keycap(label, label, () => ui.perform(i))
    play.id = prefix + '-play'
    play.setAttribute('aria-pressed', 'false')
    const slider = part('input')
    slider.id = prefix + '-seek'
    slider.type = 'range'
    slider.min = '0'
    slider.max = '100'
    slider.value = '0'
    slider.setAttribute('aria-label', tr('gesture.timeline'))
    slider.oninput = () => ui.perform(i, slider.valueAsNumber)
    const percent = part('output', '', '0%')
    percent.id = prefix + '-percent'
    group.append(play, slider, percent)
    box.append(group)
  }
  if (item.type === 'quantity') {
    const assumptions = part('div', 'logic-assume')
    const controls = fields.child(assumptions)
    controls.tick('mock', tr('cargo.sim'), false, (on) => {
      node.disabled = !on
      if (on) node.dispatchEvent(new Event('input'))
      else ui.assumed.delete(i)
      ui.preview()
    })
    const node = controls.number('count', tr('goods.count'), 0, [0, Number.MAX_SAFE_INTEGER], (v) => {
      if (!node.disabled) ui.assumed.set(i, v)
      ui.preview()
    })
    node.disabled = true
    box.append(assumptions)
  }
  if (item.type === 'heard' || item.type === 'trade') {
    const assumptions = part('div', 'logic-assume')
    const controls = fields.child(assumptions)
    let age = 0
    controls.tick('mock', tr('logic.mock'), false, (on) => {
      if (on) ui.assumed.set(i, age)
      else ui.assumed.delete(i)
      node.disabled = !on
      ui.preview()
    })
    const node = controls.number('ago', tr('logic.ago'), age, [0, limits.ms], (ms) => {
      age = ms
      if (!node.disabled) ui.assumed.set(i, age)
      ui.preview()
    })
    node.disabled = true
    box.append(assumptions)
  }
  if (item.type === 'depart' || item.type === 'go') {
    const title = tr('logic.selectMark')
    const dest = keycap(title, title, () => ui.mark(i))
    dest.id = prefix + '-place'
    box.append(dest)
  }
  host.append(top)
  if (box.childElementCount) host.append(box)
  if ('phase' in item) {
    const details = part('details', 'logic-replies')
    details.id = prefix + '-result'
    details.open = !!(item.onDone || item.onFail)
    const body = part('div', 'logic-settings')
    const replies = fields.child(body)
    const names = b.rows.flatMap((r) =>
      r.tests.flatMap((t) =>
        t.type === 'heard' && t.topic.startsWith('msg.') ? [t.topic.slice(4)] : [],
      ),
    )
    for (const k of ['onDone', 'onFail'] as const) {
      const field = messageField(
        replies,
        s,
        item[k] ?? '',
        (v, g) => {
          b.edit((r) => {
            if (v) r.actions[i][k] = v
            else delete r.actions[i][k]
          }, g)
          ui.preview()
        },
        true,
        k,
      )
      field.suggest(names)
    }
    details.append(
      part('summary', '', tr('logic.outcome')),
      body,
      part('small', '', tr('logic.outHint')),
    )
    host.append(details)
  }
  return host
}

export function rows(s: Session, b: RuleBook, ui: Refresh) {
  el('logic-tests').replaceChildren(...(b.rule?.tests ?? []).map((t, i) => row(s, b, ui, t, i)))
  el('logic-actions').replaceChildren(...(b.rule?.actions ?? []).map((a, i) => row(s, b, ui, a, i)))
}
