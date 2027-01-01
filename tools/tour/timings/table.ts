/** @file 按组查看热点，行数较多时按需追加。 */
import { compareGroups, groups, sorts, type Group, type Sort, type Baseline } from './inspect.ts'
import type { Trace } from './trace.ts'
import type { Words } from './labels.ts'
import { ms } from './stats.ts'

const select = (name: string) => document.getElementById(name) as HTMLSelectElement
const label = (w: Words, k: Sort | Group) => (k === 'p95Us' ? 'p95' : w[k])
/** @brief 以毫秒显示当前采样减去另一份采样的差。 */
export const delta = (n: number) => (n > 0 ? '+' : '') + ms(n)

/** @brief 切换语言时保留排序和分组。只为当前可见的表格行创建元素。 */
export function table(data: Trace, go: (frame: number) => void) {
  const group = select('group'),
    sort = select('sort')
  const head = document.getElementById('head')!,
    body = document.getElementById('rows')!
  const more = document.getElementById('more')!
  let w: Words,
    base: Baseline | undefined,
    rows: ReturnType<typeof compareGroups>,
    shown = 0

  function populate() {
    const end = Math.min(rows.length, shown + 32)
    for (; shown < end; shown++) {
      const r = rows[shown],
        tr = document.createElement('tr')
      const values = [r.name || '—', r.count, ms(r.p50Us), ms(r.p95Us)]
      if (r.baseline) values.push(delta(r.p95Us - r.baseline.p95Us))
      values.push(ms(r.p99Us), ms(r.maxUs), r.over)
      for (const value of values) tr.insertCell().textContent = String(value)
      const b = document.createElement('button')
      b.textContent = '#' + r.peak
      b.setAttribute('aria-label', w.jump + ' ' + r.peak + ' · ' + r.name)
      b.onclick = () => go(r.peak)
      tr.insertCell().append(b)
      body.append(tr)
    }
    more.hidden = end === rows.length
  }
  function update() {
    const by = group.value as Group
    rows = compareGroups(data, by, sort.value as Sort, base?.sampleUs)
    const titles = [
      label(w, by),
      w.count,
      'p50',
      'p95',
      ...(base ? ['Δ p95'] : []),
      'p99',
      w.maxUs,
      w.over,
      w.jump,
    ]
    const row = document.createElement('tr')
    for (const title of titles) {
      const th = document.createElement('th')
      th.textContent = title
      th.scope = 'col'
      row.append(th)
    }
    head.replaceChildren(row)
    body.replaceChildren()
    shown = 0
    populate()
    document.getElementById('table')!.scrollTop = 0
  }
  function options(target: HTMLSelectElement, list: readonly (Group | Sort)[]) {
    const prev = target.value
    target.replaceChildren(...list.map((k) => new Option(label(w, k), k)))
    if (prev) target.value = prev
  }
  group.onchange = sort.onchange = update
  more.onclick = populate
  return (text: Words, baseline?: Baseline) => {
    w = text
    base = baseline
    options(group, groups)
    options(sort, sorts)
    update()
  }
}
