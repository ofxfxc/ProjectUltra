/** @file 展示复测结果。图线标出实际上下界，所有原始值可以按路线和阶段核对。 */
import {
  groups,
  spread,
  type Group,
  type Reading,
  type Sample,
  type Side,
  type Study,
} from './analyze.ts'
import { label, languages, type Key } from './labels.ts'

const el = (id: string) => document.getElementById(id)!
const element = <T extends keyof HTMLElementTagNameMap>(name: T, s = '', className = '') => {
  const out = document.createElement(name)
  if (s) out.textContent = s
  if (className) out.className = className
  return out
}
const select = (id: string) => el(id) as HTMLSelectElement
const data: Study = JSON.parse(el('data').textContent!)
const sides = ['before', 'after'] as const
let language = navigator.language.startsWith('ja') ? 2 : navigator.language.startsWith('en') ? 1 : 0
let current = 0
let kind: Group = data.paced ? 'all' : 'callback'
const metrics = ['p95', 'p99', 'max', 'p50', 'long', 'over'] as const
type Metric = (typeof metrics)[number]
let metric: Metric = data.paced ? 'long' : 'p95'
const t = (k: Key) => label(k, language)
const number = (v: number, digits = 2) =>
  v.toLocaleString(languages[language], { maximumFractionDigits: digits })
const time = (v: number) => number(v / 1000, 4)
function display(value: number) {
  return metric === 'long' || metric === 'over' ? number(value) : time(value)
}
function choice(mode: Group) {
  kind = mode
  if (kind !== 'callback' && metric === 'over') metric = 'long'
  refresh()
}
function menu(id: string, list: readonly Key[], value: Key) {
  const box = select(id)
  box.replaceChildren(...list.map((v) => new Option(t(v), v)))
  box.value = value
  box.disabled = list.length < 2
}
function tag(k: Side, full = false) {
  const line = element('div', '', 'build ' + k)
  line.append(
    element('i'),
    element('span', t(k)),
    element('code', full ? data[k] : data[k].slice(0, 12)),
  )
  return line
}
function values(rows: Sample[], stage?: string) {
  const found: number[] = []
  for (const row of rows) {
    const reading =
      stage === undefined
        ? row.measures[kind]
        : row.stages.find((k) => k.stage === stage)?.measures[kind]
    if (reading) found.push(reading[metric])
  }
  return spread(found)
}
type Range = NonNullable<ReturnType<typeof values>>
type Row = { name: string; before?: Range; after?: Range; id?: number; count: number }
function marks(side: Side, v: Range | undefined, top: number) {
  const lane = element('span', '', 'lane ' + side)
  if (!v) return lane
  const pos = (n: number) => (100 * n) / top + '%'
  const line = element('span', '', 'line')
  line.style.left = pos(v.min)
  line.style.width = pos(v.max - v.min)
  const dot = element('span', '', 'dot')
  dot.style.left = pos(v.median)
  lane.append(line, dot)
  const name =
    t(side) +
    ' · ' +
    t('range') +
    ' ' +
    display(v.min) +
    ' – ' +
    display(v.max) +
    ' · ' +
    t('median') +
    ' ' +
    display(v.median)
  lane.title = name
  lane.setAttribute('role', 'img')
  lane.setAttribute('aria-label', name)
  return lane
}

/** @brief 同一表中的条形均从零开始，共用所选指标的最大值。没有样本的行保留为空。 */
function matrix(id: string, rows: Row[], stage = false) {
  const parent = el(id)
  const top = Math.max(1, ...rows.flatMap((r) => [r.before?.max ?? 0, r.after?.max ?? 0]))
  const unit = ['long', 'over'].includes(metric) ? t('count') : 'ms'
  const head = element('div', '', 'columns columnhead')
  head.append(
    element('div', t(stage ? 'stage' : 'route') + ' · ' + unit),
    element('span', t('before'), 'before'),
    element('span', t('after'), 'after'),
    element('span', t('change')),
    element('span', t('range')),
  )
  parent.replaceChildren(head)
  for (const row of rows) {
    const target = element('div', '', 'columns data')
    const title = element('div', '', 'row-title')
    if (row.id !== undefined) {
      const button = element('button', row.name)
      button.setAttribute('aria-pressed', String(current === row.id))
      button.setAttribute('aria-controls', 'detail')
      button.onclick = () => {
        current = row.id!
        parent
          .querySelectorAll('button')
          .forEach((el) => el.setAttribute('aria-pressed', String(el === button)))
        detail()
        if (matchMedia('(max-width:720px)').matches) el('detail').scrollIntoView({ block: 'start' })
      }
      title.append(button, element('small', t('perSide') + ' ' + number(row.count)))
    } else title.append(element('b', row.name), element('small', t('n') + ' ' + number(row.count)))
    const diff = row.before && row.after ? row.after.median - row.before.median : undefined
    const delta =
      diff === undefined ? '—' : (diff > 0 ? '+' : diff < 0 ? '−' : '') + display(Math.abs(diff))
    const plot = element('div', '', 'track')
    plot.append(marks('before', row.before, top), marks('after', row.after, top))
    target.append(title)
    for (const side of sides) {
      const v = row[side]
      const col = element('div', '', side + ' value')
      col.append(element('small', t(side), 'mobile'), element('b', v ? display(v.median) : '—'))
      if (v && v.max !== v.min) col.append(element('small', display(v.min) + ' – ' + display(v.max)))
      target.append(col)
    }
    const deltaCol = element(
      'div',
      '',
      diff === undefined || !diff ? 'delta' : diff < 0 ? 'delta decrease' : 'delta increase',
    )
    deltaCol.append(element('small', t('change'), 'mobile'), element('b', delta))
    target.append(deltaCol, plot)
    parent.append(target)
  }
  if (rows.every((row) => !row.before && !row.after)) parent.append(element('p', t('empty'), 'no-data'))
}

function runRows() {
  const route = data.routes[current]
  const scroll = element('div', '', 'overflow')
  scroll.tabIndex = 0
  scroll.setAttribute('role', 'region')
  scroll.setAttribute('aria-label', t('detail'))
  const table = element('table')
  const header = table.createTHead().insertRow()
  for (const text of [
    t('run'),
    t('n'),
    'p50 · ms',
    'p95 · ms',
    'p99 · ms',
    t('max') + ' · ms',
    t('late'),
    t('long'),
    kind === 'callback' ? t('over') : 'Hz',
    t('diff'),
  ]) {
    const cell = element('th', text)
    cell.scope = 'col'
    header.append(cell)
  }
  const body = table.createTBody()
  const fields = (m: Reading) => [
    number(m.count),
    time(m.p50),
    time(m.p95),
    time(m.p99),
    time(m.max),
    number(m.peak),
    number(m.long),
    kind === 'callback' ? number(m.over) : m.total ? number((m.count * 1e6) / m.total) : '—',
  ]
  for (const side of sides)
    for (const [i, sample] of route[side].entries()) {
      const row = body.insertRow()
      row.className = side
      const key = element('th', t(side) + ' ' + (i + 1))
      key.title = sample.source
      key.scope = 'row'
      row.append(key)
      const m = sample.measures[kind]
      for (const v of [
        ...(m ? fields(m) : Array<string>(8).fill('—')),
        route.shots ? number(sample.changed) : '—',
      ])
        row.insertCell().textContent = v
    }
  scroll.append(table)
  el('runs').replaceChildren(scroll)
}

function detail() {
  const r = data.routes[current]
  el('title').textContent = r.title
  const sub = el('subline')
  sub.textContent = [
    number(r.frames) + ' ' + t('frames'),
    number(r.shots) + ' ' + t('shot'),
    r.trace.slice(0, 10),
  ].join('  ·  ')
  const changed = sides.some((k) => r[k].some((s) => s.changed))
  const note = el('evidence')
  note.textContent = t(!r.shots ? 'missing' : changed ? 'different' : 'same')
  note.classList.toggle('attention', changed)
  runRows()
  const byStage = r.before[0].stages.map(({ stage, measures }) => ({
    name: stage,
    count: measures[kind]?.count ?? 0,
    before: values(r.before, stage),
    after: values(r.after, stage),
  }))
  matrix(
    'stages',
    byStage.sort((a, b) => b.count - a.count),
    true,
  )
  el('meaning').textContent = t(kind === 'callback' ? 'timing' : 'cadence')
}
function refresh() {
  document.documentElement.lang = languages[language]
  document.title = t('title') + ' · ProjectUltra'
  document.querySelectorAll<HTMLElement>('[data-key]').forEach((x) => {
    x.textContent = t(x.dataset.key as Key)
  })
  el('targets').replaceChildren(tag('before'), tag('after'))
  select('lang').value = String(language)
  menu('kind', data.paced ? groups : ['callback'], kind)
  menu(
    'metric',
    metrics.filter((m) => m !== 'over' || kind === 'callback'),
    metric,
  )
  matrix(
    'overview',
    data.routes.map((r, id) => ({
      name: r.title,
      before: values(r.before),
      after: values(r.after),
      count: r.before.length,
      id,
    })),
  )
  detail()
  const notes = el('list')
  notes.replaceChildren(
    tag('before', true),
    tag('after', true),
    element('p', t('browser') + ' · ' + data.browser),
  )
  if (data.routes.some((r) => r.before.length === 1))
    notes.append(element('p', t('capped'), 'attention'))
}
select('lang').onchange = () => {
  language = Number(select('lang').value)
  refresh()
}
select('kind').onchange = () => choice(select('kind').value as Group)
select('metric').onchange = () => {
  metric = select('metric').value as Metric
  refresh()
}
refresh()
