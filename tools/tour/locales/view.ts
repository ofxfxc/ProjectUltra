/** @file 离线对照页。所有人工记录仅存于内存，使用受版本约束的 JSON 交接。 */
import { language } from '../labels.ts'
import type { Parallel, Pair } from './align.ts'
import { type Label, label } from './labels.ts'
import { fromFile, includes, key, sheet, toFile, type Marks, type Group } from './marks.ts'
import { card, el, type Mark } from './card.ts'
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const btn = (id: string) => get<HTMLButtonElement>(id)
const select = (id: string) => get<HTMLSelectElement>(id)
const data: Parallel = JSON.parse(get('data').textContent!)
const lang = select('lang'),
  route = select('route'),
  group = select('group'),
  jump = select('jump')
const search = get<HTMLInputElement>('search')
const zoom = get<HTMLDialogElement>('zoom')
const file = get<HTMLInputElement>('file')
const groups: Group[] = ['screens', 'alerts', 'waits', 'todo', 'fix', 'all']
const t = (k: Label) => label(k, lang.value)
const format = (n: number) => n.toLocaleString(lang.value)
let marks: Marks = new Map()
let filtered: Pair[] = [],
  pos = 0
let revision = 0
const total = data.rows.length * data.languages.length
const start = data.rows.some((r) => r.interrupted || r.marked) ? 'screens' : 'all'
const index = data.rows.map((r) =>
  [
    r.route,
    r.step,
    r.keys,
    ...r.fields,
    ...r.cells.flatMap((c) => [
      c.chapter,
      c.label,
      c.locale,
      c.language,
      c.note,
      c.stage,
      c.room,
      c.error,
      ...(c.values ?? []),
    ]),
  ]
    .join(' ')
    .normalize('NFKC')
    .toLowerCase(),
)
function report(text: string, bad = false) {
  get('result').dataset.bad = String(bad)
  get('result').textContent = text
}
function download(name: string, content: string, mime: string) {
  const a = el('a')
  const url = URL.createObjectURL(new Blob([content], { type: mime + ';charset=utf-8' }))
  a.download = name
  a.href = url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  report(t('saved'))
}
function summary() {
  const values = Array.from(marks.values())
  const checked = values.filter((v) => v.result === 'ok').length,
    todo = values.filter((v) => v.result === 'fix').length
  get('progress').textContent = [
    t('ok') + ' ' + format(checked),
    t('fix') + ' ' + format(todo),
    t('open') + ' ' + format(total - checked - todo),
  ].join('  ·  ')
}
function visible() {
  const term = search.value.trim().normalize('NFKC').toLowerCase()
  return data.rows.filter(
    (r, i) =>
      (!route.value || route.value === r.route) &&
      includes(r, marks, group.value as Group) &&
      (!term || index[i].includes(term)),
  )
}
function enlarge(path: string, title: string) {
  const img = get<HTMLImageElement>('large')
  get('zoomtitle').textContent = img.alt = title
  img.src = path
  zoom.showModal()
}
function tally(row: Pair, locale: string, m: Mark) {
  const k = key(row, locale)
  if (!m.note && m.result === 'open') marks.delete(k)
  else marks.set(k, m)
  revision++
  report(t('changed'))
  summary()
  if (!includes(row, marks, group.value as Group)) {
    refresh('', 1)
    if (filtered.length) jump.focus()
    else group.focus()
  }
}
function draw() {
  const r = filtered[pos]
  const context = get('context'),
    cards = get('cards')
  jump.value = r?.id ?? ''
  btn('prev').disabled = pos <= 0
  btn('next').disabled = pos >= filtered.length - 1
  jump.disabled = !r
  get('count').textContent = (r ? format(pos + 1) : '0') + ' / ' + format(filtered.length)
  cards.replaceChildren()
  context.replaceChildren()
  if (!r) {
    context.append(el('strong', t('none')))
    return
  }
  context.append(
    el('strong', t('route') + ' ' + r.route + ' · ' + t('label') + ' ' + r.step),
    el('span', t('keys') + '  ' + (r.keys === '—' ? t('skip') : r.keys)),
  )
  if (r.fields.length)
    context.append(el('span', t('change') + ' · ' + r.fields.join(', '), 'flag alert'))
  if (r.interrupted) context.append(el('span', t('stopped'), 'flag alert'))
  if (r.delayed) context.append(el('span', t('waits'), 'flag'))
  for (const c of r.cells)
    cards.append(
      card(
        r,
        c,
        marks.get(key(r, c.locale)) ?? { result: 'open', note: '' },
        t,
        (m) => tally(r, c.locale, m),
        enlarge,
      ),
    )
}

function chosenLanguage() {
  const exact = data.languages.indexOf(lang.value)
  return exact >= 0
    ? exact
    : Math.max(
        0,
        data.languages.findIndex((l) => language(l) === lang.value),
      )
}
function refresh(id = '', direction = 0) {
  const column = chosenLanguage()
  const prior = filtered[pos]
  filtered = visible()
  pos = filtered.findIndex((r) => r.id === id)
  if (pos < 0 && direction && prior) {
    const at = filtered.findIndex(
      (r) => r.route > prior.route || (r.route === prior.route && r.step > prior.step),
    )
    pos = (at < 0 ? filtered.length : at) + (direction < 0 ? -1 : 0)
  }
  pos = Math.max(0, Math.min(pos, filtered.length - 1))
  jump.replaceChildren(
    ...filtered.map((r) => {
      const c = r.cells[column]
      return new Option(r.route + '  /  ' + r.step + '  ·  ' + (c.label || c.chapter || r.keys), r.id)
    }),
  )
  btn('excel').disabled = !filtered.length
  draw()
}
function move(delta: number) {
  const target = filtered[pos + delta]
  if (!target) return
  if (group.value === 'todo' || group.value === 'fix') refresh(target.id, delta)
  else {
    pos += delta
    draw()
  }
}
function translate() {
  document.documentElement.lang = lang.value
  document.title = 'ProjectUltra · ' + t('heading')
  document
    .querySelectorAll<HTMLElement>('[data-ui]')
    .forEach((node) => (node.textContent = t(node.dataset.ui as Label)))
  jump.setAttribute('aria-label', t('select'))
  lang.setAttribute('aria-label', t('language'))
  const priorRoute = route.value,
    priorGroup = group.value || start
  const column = chosenLanguage()
  route.replaceChildren(
    new Option(t('any'), ''),
    ...data.routes.map((r) => new Option(r.id + ' · ' + r.titles[column], r.id)),
  )
  route.value = priorRoute
  group.replaceChildren(...groups.map((k) => new Option(t(k), k)))
  group.value = priorGroup
  const sum = (k: 'compared' | 'steps' | 'changed') =>
    format(data.routes.reduce((total, r) => total + r[k], 0))
  get('metrics').textContent = [
    data.languages.join(' / '),
    t('steps') + ' ' + sum('compared') + ' / ' + sum('steps'),
    t('change') + ' ' + sum('changed'),
  ].join('  ·  ')
  get('routes').replaceChildren(
    ...data.routes.map((r) => {
      const row = el('div')
      row.append(
        el('strong', r.id + ' · ' + r.titles[column]),
        el(
          'span',
          t('steps') +
            ' ' +
            r.compared +
            '/' +
            r.steps +
            ' · ' +
            t('checks') +
            ' ' +
            r.checks +
            (r.stopped ? ' · ' + t('stopped') : ''),
        ),
        el(
          'span',
          r.lengths.map((l, i) => data.languages[i] + ' ' + format(l)).join(' / ') + ' ' + t('frame'),
        ),
      )
      return row
    }),
  )
  report(revision ? t('changed') : '')
  summary()
  refresh(filtered[pos]?.id)
}
function reset() {
  route.value = ''
  group.value = start
  search.value = ''
  refresh()
}
btn('prev').onclick = () => move(-1)
btn('next').onclick = () => move(1)
btn('reset').onclick = reset
btn('close').onclick = () => zoom.close()
jump.onchange = () => {
  pos = jump.selectedIndex
  draw()
}
lang.onchange = translate
route.onchange = group.onchange = search.oninput = () => refresh()
btn('save').onclick = () => {
  download('Review-' + data.basis.slice(0, 10) + '.json', toFile(data, marks), 'application/json')
  revision = 0
}
btn('excel').onclick = () =>
  download('Review-' + data.basis.slice(0, 10) + '.csv', sheet(data, marks, visible()), 'text/csv')
btn('load').onclick = () => file.click()
file.onchange = async () => {
  const f = file.files?.[0]
  file.value = ''
  if (!f) return
  try {
    if (!f.size || f.size > 64 * 1024 * 1024) throw Error('size')
    const result = fromFile(data, JSON.parse(await f.text()))
    if ((marks.size || revision) && !confirm(t('swap'))) return
    marks = result
    revision = 0
    summary()
    refresh(filtered[pos]?.id)
    report(t('loaded'))
  } catch {
    report(t('bad'), true)
  }
}
document.addEventListener('keydown', (e) => {
  if (
    zoom.open ||
    e.defaultPrevented ||
    e.altKey ||
    e.isComposing ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    (e.target instanceof Element && e.target.closest('select,input,textarea,[contenteditable]'))
  )
    return
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault()
  move(e.key === 'ArrowLeft' ? -1 : 1)
})
get('hash').textContent = data.html
const preferred = new URLSearchParams(location.search).get('lang')
lang.value = language(preferred || navigator.language || data.languages[0])
translate()
