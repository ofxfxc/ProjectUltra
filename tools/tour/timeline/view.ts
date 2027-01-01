/** @file 可离线使用的时间轴。只引用工具分配的相册编号，标记与标题只写入文本节点。 */
import { display } from '../../../src/maker/publish/credits.ts'
import { timecode } from '../report.ts'
import { language } from '../labels.ts'
import { text, titles, type Label } from './labels.ts'
import { select, selectedTable, type Field, type Period } from './select.ts'
import type { Timeline } from './trace.ts'
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const elem = <K extends keyof HTMLElementTagNameMap>(tag: K, s?: string) => {
  const e = document.createElement(tag)
  if (s !== undefined) e.textContent = display(s)
  return e
}
const data: Timeline = JSON.parse(get('data').textContent!)
const lang = get<HTMLSelectElement>('lang')
const route = get<HTMLSelectElement>('route')
const group = get<HTMLSelectElement>('field')
const search = get<HTMLInputElement>('find')
const clear = get<HTMLButtonElement>('clear')
const choices = get('values')
const save = get<HTMLButtonElement>('save')
const rules: Partial<Record<Field, Set<string>>> = {}
const perPage = 12
let field: Field = 'stage'
let result: ReturnType<typeof select>
let start = 0,
  limit = 60
const t = (key: Label) => text(key, lang.value)
const val = (s: string) => display(s) || '(' + t('empty') + ')'
const count = (n: number) => n.toLocaleString(lang.value)
function metric(label: Label, value: string) {
  const pair = elem('div')
  pair.append(elem('dt', t(label)), elem('dd', value))
  return pair
}
function card({ track, from, to, value }: Period) {
  const row = elem('article'),
    info = elem('div'),
    stats = elem('dl'),
    links = elem('nav')
  info.className = 'row'
  info.append(
    elem('h2', val(value)),
    elem('p', track.id + ' · ' + track.title + (track.status === 'failed' ? ' · ' + t('failed') : '')),
  )
  stats.append(
    metric('start', timecode(from)),
    metric('reel', timecode(from + track.offset)),
    metric('frames', from + '–' + to),
    metric('length', count(to - from + 1)),
  )
  const album = elem('a', t('album'))
  album.href = track.id + '/index.html'
  links.append(album)
  if (track.movie) {
    const play = elem('a', t('movie'))
    play.href = track.id + '/play.mp4#t=' + ((from - 1) / 60).toFixed(6) + ',' + (to / 60).toFixed(6)
    links.append(play)
  }
  info.append(stats, links)
  row.append(info)
  const sample = track.photos.find((s) => s.frame >= from && s.frame <= to)
  if (sample) {
    const a = elem('a'),
      pic = elem('img')
    a.className = 'still'
    pic.src = a.href = track.id + '/screens/' + String(sample.number).padStart(3, '0') + '.png'
    pic.width = 768
    pic.height = 432
    pic.alt = display(sample.title)
    a.append(pic, elem('span', t('first') + ' · ' + timecode(sample.frame)))
    row.append(a)
  }
  return row
}
function show() {
  const rows = result.periods.slice(start, start + perPage)
  get('list').replaceChildren(...rows.map(card))
  get('page').textContent = rows.length
    ? count(start + 1) + '–' + count(start + rows.length) + ' / ' + count(result.periods.length)
    : t('none')
  get<HTMLButtonElement>('prev').disabled = !start
  get<HTMLButtonElement>('next').disabled = start + rows.length >= result.periods.length
}
function toggle(key: Field, value: string) {
  const set = (rules[key] ??= new Set())
  if (set.has(value)) set.delete(value)
  else set.add(value)
  if (!set.size) delete rules[key]
  refresh()
}
function options() {
  const query = search.value.trim().toLowerCase()
  const ordered = Array.from(result.values)
    .filter(([v]) => val(v).toLowerCase().includes(query))
    .sort((a, b) => b[1] - a[1])
  const scroll = choices.scrollTop
  choices.replaceChildren()
  for (const [value, n] of ordered.slice(0, limit)) {
    const label = elem('label'),
      box = elem('input'),
      bar = elem('meter')
    box.type = 'checkbox'
    box.checked = !!rules[field]?.has(value)
    box.onchange = () => {
      const focus = box === document.activeElement,
        i = Array.from(choices.children).indexOf(label)
      toggle(field, value)
      if (focus) choices.children[i]?.querySelector('input')?.focus({ preventScroll: true })
    }
    bar.setAttribute('aria-hidden', 'true')
    bar.max = ordered[0][1] || 1
    bar.value = n
    label.className = 'entry'
    label.append(box, elem('span', val(value)), elem('small', count(n)), bar)
    choices.append(label)
  }
  if (!ordered.length) choices.append(elem('p', t('none')))
  if (ordered.length > limit) {
    const more = elem('button', t('more'))
    more.onclick = () => {
      const i = limit
      limit += 60
      options()
      choices.children[i]?.querySelector('input')?.focus()
    }
    choices.append(more)
  }
  choices.scrollTop = scroll
}
function refresh() {
  const tracks = data.tracks.filter((x) => !route.value || x.id === route.value)
  result = select(tracks, field, rules)
  save.disabled = !result.total
  const active = get('active')
  active.replaceChildren()
  for (const key of titles) {
    const selected = rules[key]
    if (!selected?.size) continue
    const value = selected.size > 3 ? count(selected.size) : Array.from(selected, val).join(' / ')
    const b = elem('button', t(key) + ' · ' + value + ' ×')
    b.setAttribute('aria-label', t('clear') + ' · ' + t(key) + ' · ' + value)
    b.onclick = () => {
      delete rules[key]
      refresh()
      group.focus()
    }
    active.append(b)
  }
  clear.disabled = !rules[field]?.size
  get('stats').replaceChildren(
    metric('tally', count(result.total)),
    metric('duration', timecode(result.total + 1)),
    metric('periods', count(result.periods.length)),
  )
  options()
  start = 0
  show()
}
function draw() {
  document.documentElement.lang = lang.value
  document.title = 'ProjectUltra · ' + t('title')
  for (const n of document.querySelectorAll<HTMLElement>('[data-t]'))
    n.textContent = t(n.dataset.t as Label)
  lang.setAttribute('aria-label', t('languageUI'))
  search.placeholder = t('filter')
  search.setAttribute('aria-label', t('filter'))
  const keep = route.value
  route.replaceChildren(
    new Option(t('back'), ''),
    ...data.tracks.map(
      (x) =>
        new Option(
          x.id + ' · ' + display(x.title) + (x.status === 'failed' ? ' · ' + t('failed') : ''),
          x.id,
        ),
    ),
  )
  route.value = keep
  group.replaceChildren(...titles.map((k) => new Option(t(k) + ' · ' + k, k)))
  group.value = field
  refresh()
}
save.onclick = () => {
  const sheet = selectedTable(data.html, field, rules, result.periods)
  const a = elem('a')
  a.download = 'timeline-' + field + '.csv'
  a.href = URL.createObjectURL(new Blob([sheet], { type: 'text/csv;charset=utf-8' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
lang.value = language(navigator.language)
lang.onchange = draw
get('hash').textContent = 'SHA-256 · ' + data.html
function change() {
  field = group.value as Field
  limit = 60
  search.value = ''
  choices.scrollTop = 0
  refresh()
}
group.onchange = route.onchange = change
clear.onclick = () => {
  delete rules[field]
  refresh()
  group.focus()
}
get('reset').onclick = () => {
  for (const k of titles) delete rules[k]
  route.value = ''
  group.value = 'stage'
  change()
}
search.oninput = () => {
  limit = 60
  choices.scrollTop = 0
  options()
}
get('next').onclick = () => {
  start += perPage
  show()
}
get('prev').onclick = () => {
  start = Math.max(0, start - perPage)
  show()
}
draw()
