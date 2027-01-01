/** @file 待办清单侧栏、筛选、逐项核对进度。 */
import { el, btn, input, select, all, pressed, link, node, addOptions } from './dom.ts'
import { states, type State, type Plan } from './profile.ts'
import { list } from './plan.ts'
import { groups, type Task } from './tasks.ts'
import { sources } from './sources.ts'
const pad = (n: number) => String(n).padStart(2, '0')

/** @brief 切换任务仅更新已选卡片。用户录入的索引不会出现在外部链接和联系提纲。 */
export function queue(update: () => void) {
  let plan: Plan,
    rows: Task[] = [],
    shown: Task[] = []
  let active: Task | undefined
  const panel = el('tasks')
  const state = (t: Task) => plan.entries[t.id]?.state ?? 'todo'
  function focus() {
    if (!active) return
    el('task').focus({ preventScroll: true })
    if (matchMedia('(max-width:800px)').matches) el('card').scrollIntoView({ block: 'start' })
  }
  function location() {
    for (const b of all('[data-item]')) {
      if (b.dataset.item === active?.id) {
        b.setAttribute('aria-current', 'step')
        const p = panel.getBoundingClientRect(),
          r = b.getBoundingClientRect()
        if (r.top < p.top || r.bottom > p.bottom) panel.scrollTop += r.top - p.top - 28
      } else b.removeAttribute('aria-current')
    }
  }
  // 窗口宽度和语言字体变化后，侧栏仍指向当前事项。
  if (typeof ResizeObserver === 'function')
    new ResizeObserver(() => {
      if (panel.clientHeight) location()
    }).observe(panel)
  function detail() {
    el('card').hidden = !active
    el('nothing').hidden = !!active
    location()
    if (!active) return
    const step = active
    const status = state(step)
    el('badge').dataset.state = status
    el('badge').textContent = states[status]
    el('where').textContent = pad(rows.indexOf(step) + 1) + '　/　' + groups[step.section]
    el('task').textContent = step.title
    el('details').textContent = step.details
    el('record').textContent = step.record
    el('links').replaceChildren(...step.links.map(link))
    input('note').value = plan.entries[step.id]?.note ?? ''
    for (const item of all('#states button')) pressed(item, item.dataset.state === status)
    btn('previous').disabled = shown.indexOf(step) <= 0
    btn('next').disabled = shown.at(-1) === step
  }
  function render() {
    const filter = select('filter').value
    const query = input('search').value.trim().toLowerCase()
    const old = Math.max(0, active ? shown.indexOf(active) : 0)
    shown = rows.filter(
      (t) =>
        (!filter || state(t) === filter) &&
        (!query ||
          [t.title, groups[t.section], t.details, t.record, ...t.links.map((k) => sources[k][0])]
            .join(' ')
            .toLowerCase()
            .includes(query)),
    )
    if (!active || !shown.includes(active)) active = shown[Math.min(old, shown.length - 1)]
    const n = rows.filter((t) => state(t) === 'ready').length
    el('counter').textContent =
      n + ' / ' + rows.length + '　·　' + rows.filter((t) => state(t) === 'ask').length + ' 项需咨询'
    const bar = el<HTMLProgressElement>('progress')
    bar.max = rows.length
    bar.value = n
    const contents = document.createDocumentFragment()
    let section = ''
    for (const t of shown) {
      if (t.section !== section) {
        section = t.section
        contents.append(node('h3', groups[t.section]))
      }
      const b = node('button')
      const mark = node('span', '', 'flag')
      mark.dataset.state = state(t)
      b.dataset.item = t.id
      b.title = states[state(t)]
      b.setAttribute('aria-label', t.title + ' · ' + states[state(t)])
      b.append(node('span', pad(rows.indexOf(t) + 1)), node('span', t.title), mark)
      b.onclick = () => {
        active = t
        detail()
        focus()
      }
      contents.append(b)
    }
    panel.replaceChildren(contents)
    detail()
  }
  function change(state: State, note: string) {
    if (!active) return
    if (state === 'todo' && !note) delete plan.entries[active.id]
    else plan.entries[active.id] = { state, note }
    update()
  }
  function next(n: number) {
    if (!active) return
    const item = shown[shown.indexOf(active) + n]
    if (item) {
      active = item
      detail()
      focus()
    }
  }
  btn('next').onclick = () => next(1)
  btn('previous').onclick = () => next(-1)
  input('note').oninput = () => {
    if (active) change(state(active), input('note').value)
  }
  input('search').oninput = () => {
    active = undefined
    render()
  }
  select('filter').onchange = () => {
    active = undefined
    render()
  }
  addOptions('filter', states)
  for (const [id, text] of Object.entries(states)) {
    const b = node('button', text)
    b.dataset.state = id
    b.onclick = () => {
      const prior = active
      change(id as State, input('note').value)
      render()
      if (prior !== active) focus()
    }
    el('states').append(b)
  }
  function clear() {
    select('filter').value = input('search').value = ''
    active = undefined
    panel.scrollTop = 0
    render()
  }
  btn('all').onclick = clear
  return (value: Plan) => {
    plan = value
    rows = list(plan.profile)
    clear()
  }
}
