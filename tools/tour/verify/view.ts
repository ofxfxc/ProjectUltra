/** @file 仅浏览预生成的核对报告和固定编号的相册。不执行作品、输入或存档。 */
import { display } from '../../../src/maker/publish/credits.ts'
import { language } from '../labels.ts'
import { timecode } from '../report.ts'
import type { Results, Review, Still } from './summary.ts'
import { word, type Word } from './labels.ts'

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) => {
  const e = document.createElement(tag)
  if (text !== undefined) e.textContent = display(text)
  return e
}
const data: Results = JSON.parse(byId('data').textContent!)
if (data.timeline) {
  const jump = byId<HTMLAnchorElement>('timeline')
  jump.href = 'timeline.html'
  jump.hidden = false
}
const routes = data.routes
const lang = byId<HTMLSelectElement>('lang')
const search = byId<HTMLInputElement>('search')
const stop = byId<HTMLInputElement>('stop')
const modal = byId<HTMLDialogElement>('viewer')
const t = (k: Word) => word(k, lang.value)
const number = (n: number) => n.toLocaleString(lang.value)
const total = (f: (r: Review) => number) => number(routes.reduce((a, r) => a + f(r), 0))
function badge(r: Review) {
  const e = node('span', t(r.status === 'failed' ? 'fail' : r.status))
  e.className = 'badge ' + r.status
  return e
}
function link(path: string, key: Word) {
  const e = node('a', t(key))
  e.href = path
  return e
}
function photo(r: Review, s: Still) {
  return r.id + '/screens/' + String(s.number).padStart(3, '0') + '.png'
}
function facts(list: HTMLDListElement, rows: [Word, string][]) {
  list.replaceChildren()
  for (const [key, value] of rows) {
    const e = node('div')
    e.append(node('dt', t(key)), node('dd', value))
    list.append(e)
  }
}
let current: Review | undefined
const all = routes.flatMap((r) => r.shots.map((s) => ({ r, s })))
let matches = all
let index = 0,
  shown = 0
const batch = 24

function navigation() {
  const list = byId('routes')
  list.setAttribute('aria-label', t('list'))
  list.replaceChildren()
  const compact = byId<HTMLSelectElement>('compact')
  compact.setAttribute('aria-label', t('list'))
  compact.replaceChildren()
  const choose = (r?: Review) => {
    current = r
    compact.value = r?.id ?? ''
    for (const other of list.querySelectorAll('button'))
      other.setAttribute('aria-pressed', String(other.dataset.id === compact.value))
    selection()
    filter()
  }
  compact.onchange = () => choose(routes.find((r) => r.id === compact.value))
  for (const r of [undefined, ...routes]) {
    const b = node('button')
    b.dataset.id = r?.id ?? ''
    b.setAttribute('aria-pressed', String(current === r))
    b.append(node('b', r?.id ?? '∗'), node('span', r?.title ?? t('showAll')))
    if (r) b.append(badge(r))
    b.onclick = () => choose(r)
    compact.add(
      new Option(
        r
          ? r.id + '  ' + t(r.status === 'failed' ? 'fail' : r.status) + ' · ' + display(r.title)
          : t('showAll'),
        r?.id ?? '',
        false,
        current === r,
      ),
    )
    list.append(b)
  }
}

function selection() {
  const panel = byId('route')
  panel.replaceChildren()
  const r = current
  panel.hidden = !r
  if (!r) return
  const title = node('h2', r.title)
  const info = node('div')
  info.className = 'line'
  info.append(badge(r), node('span', [r.locale, r.room, r.stage].filter(Boolean).join(' · ')))
  panel.append(info, title)
  if (r.error) {
    const problem = node('p', r.error)
    problem.className = 'warning'
    panel.append(problem)
  }
  const fields = node('dl')
  facts(fields, [
    ['steps', number(r.steps) + ' / ' + number(r.planned)],
    ['checks', number(r.passed) + ' / ' + number(r.checks)],
    ['chapters', number(r.chapters)],
    ['frames', number(r.frames)],
  ])
  const links = node('div')
  links.className = 'links'
  links.append(link(r.id + '/index.html', 'open'), link(r.id + '/route.json', 'inputs'))
  if (r.words) links.append(link(r.id + '/words.html', 'words'))
  if (r.movie) links.append(link(r.id + '/play.mp4', 'movie'))
  panel.append(fields, links)
}

const position = (s: Still) => [s.chapter, s.room, s.stage, s.focus].filter(Boolean).join(' · ')
function show(n: number) {
  if (!matches.length) return
  index = (n + matches.length) % matches.length
  const { s, r } = matches[index]
  byId('number').textContent =
    number(index + 1) + ' / ' + number(matches.length) + '　·　' + display(r.title)
  const img = byId<HTMLImageElement>('photo')
  img.src = photo(r, s)
  img.alt = display(s.title)
  byId('heading').textContent = display(s.title)
  byId('scene').textContent = display(
    [timecode(s.frame) + '　' + t('steps') + ' ' + s.step, position(s)].filter(Boolean).join(' · '),
  )
  const note = byId('note')
  note.textContent = display(s.stopped ? (r.error ?? '') : (s.note ?? ''))
  note.hidden = !note.textContent
  note.className = s.stopped ? 'warning' : ''
  byId('digest').textContent = 'SHA-256  ' + s.sha256
  const links = byId('context')
  links.replaceChildren(link(r.id + '/index.html#s' + s.number, 'locate'), link(photo(r, s), 'image'))
  if (r.movie) links.append(link(r.id + '/play.mp4#t=' + ((s.frame - 1) / 60).toFixed(3), 'movie'))
  for (const id of ['prev', 'next']) byId<HTMLButtonElement>(id).disabled = matches.length < 2
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}

function append() {
  const end = Math.min(matches.length, shown + batch)
  const grid = byId('frames')
  for (let i = shown; i < end; i++) {
    const { s, r } = matches[i]
    const b = node('button')
    const img = node('img')
    img.alt = ''
    img.src = photo(r, s)
    img.loading = 'lazy'
    img.width = 768
    img.height = 432
    const order = node('span')
    order.append(
      node('code', r.id + ' / ' + String(s.number).padStart(2, '0')),
      node('time', timecode(s.frame)),
    )
    if (s.stopped) {
      b.className = 'stopped'
      order.prepend(badge(r))
    }
    b.append(img, order, node('strong', s.title), node('small', position(s)))
    b.onclick = () => show(i)
    grid.append(b)
  }
  shown = end
  byId('more').hidden = shown === matches.length
}

function filter() {
  const text = search.value.trim().normalize('NFKC').toLowerCase()
  matches = all.filter(
    ({ r, s }) =>
      (!current || current === r) &&
      (!stop.checked || s.stopped) &&
      (!text ||
        [r.title, s.title, s.note ?? '', position(s)].some((x) =>
          x.normalize('NFKC').toLowerCase().includes(text),
        )),
  )
  shown = 0
  byId('frames').replaceChildren()
  byId('count').textContent =
    number(matches.length) + ' / ' + number(current ? current.shots.length : all.length)
  byId('empty').hidden = matches.length > 0
  byId<HTMLButtonElement>('reset').disabled = !(text || stop.checked || current)
  append()
}

function draw() {
  document.documentElement.lang = lang.value
  document.title = 'ProjectUltra · ' + t('title')
  for (const e of document.querySelectorAll<HTMLElement>('[data-t]'))
    e.textContent = t(e.dataset.t as Word)
  lang.setAttribute('aria-label', t('language'))
  search.setAttribute('aria-label', t('query'))
  search.placeholder = t('query')
  facts(byId('metrics'), [
    ['list', number(routes.length)],
    ['checks', total((r) => r.passed) + ' / ' + total((r) => r.checks)],
    ['frames', total((r) => r.frames)],
    ['failures', number(routes.filter((r) => r.error).length)],
  ])
  byId('metrics').classList.toggle(
    'problems',
    routes.some((r) => r.error),
  )
  navigation()
  selection()
  filter()
}
byId('hash').textContent = 'HTML SHA-256  ' + data.html + ' · Chromium ' + data.browser
byId('more').onclick = () => {
  const start = shown
  append()
  byId('frames').querySelectorAll('button')[start]?.focus()
}
byId('reset').onclick = () => {
  search.value = ''
  stop.checked = false
  current = undefined
  draw()
  search.focus()
}
search.oninput = filter
stop.onchange = filter
lang.onchange = draw
byId('prev').onclick = () => show(index - 1)
byId('next').onclick = () => show(index + 1)
byId('close').onclick = () => modal.close()
modal.onkeydown = (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    show(index + (e.key === 'ArrowRight' ? 1 : -1))
  }
}
lang.value = language(routes[0].locale)
draw()
