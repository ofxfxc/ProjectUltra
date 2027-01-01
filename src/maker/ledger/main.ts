/** @file 在发行核对包内单独运行。清单、玩家 ZIP、旧表和手动填写的内容都只留在用户的浏览器里。 */
import { display } from '../publish/credits.ts'
import type { Locale } from '../project/schema.ts'
import { language, type Key } from './language.ts'
import { el, localFiles, type Desk } from './files.ts'
import {
  readLedger,
  keyOf,
  fields,
  status,
  decisions,
  reviewLimits,
  type Decision,
  type Field,
  type Material,
} from './model.ts'
import { changeScope } from './compare.ts'

const raw = JSON.parse(el('record').textContent!)
el('notices').textContent = raw.notices ?? ''
const locale = el<HTMLSelectElement>('locale')
locale.value = raw.locale
const desk: Desk = {
  t: language(raw.locale),
  book: readLedger(raw.manifest),
  compared() {
    filtersForBook()
    index()
    headline()
  },
  replace(next) {
    desk.book = next
    scope.value = next.scope
    current = next.entries[0]
    find.value = ''
    filter.value = 'all'
    fill()
  },
}
const t = (k: Key) => desk.t(k)
const files = localFiles(desk)
let current = desk.book.entries[0]
const scope = el<HTMLInputElement>('scope')
const find = el<HTMLInputElement>('find')
const filter = el<HTMLSelectElement>('filters')
const decision = el<HTMLSelectElement>('decision')
const controls = new Map<Field, HTMLTextAreaElement>()
const expiry = document.createElement('input')
const filters = ['all', 'todo', 'recorded', 'hold', 'expired', 'incomplete', 'unknown'] as const
const kind = (r: Material) => t(`release.${r.kind}`)
const label = (r: Material) => display(r.label) || display(r.id)
const grade = (r: Material) => status(desk.book, r)

function options(node: HTMLSelectElement, values: readonly Key[]) {
  const before = node.value
  node.replaceChildren(...values.map((v) => new Option(t(v), v)))
  if (values.some((k) => k === before)) node.value = before
}
function filtersForBook() {
  options(filter, files.comparing() ? [...filters, 'differences'] : filters)
}
function flag(node: HTMLElement, row: Material) {
  const key = grade(row)
  node.dataset.state = key
  node.textContent = t(key)
}
const visible = new Set<Material>()
/** @brief 聚焦行、筛选结果和统计均根据同一份工作表计算。 */
function index() {
  const term = find.value.trim().toLowerCase()
  const list = el('records')
  const wanted = filter.value
  let completed = 0
  const buttons = []
  visible.clear()
  for (const row of desk.book.entries) {
    const state = grade(row)
    if (state === 'recorded') completed++
    if (wanted === 'differences') {
      if (!files.different(row)) continue
    } else if (wanted === 'todo' ? state === 'recorded' : wanted !== 'all' && wanted !== state) continue
    if (
      term &&
      ![row.label, row.credit, keyOf(row), kind(row), ...Object.values(row.note.details)].some((s) =>
        display(s).toLowerCase().includes(term),
      )
    )
      continue
    const b = document.createElement('button')
    b.dataset.record = keyOf(row)
    b.setAttribute('aria-current', String(row === current))
    const name = document.createElement('strong')
    name.textContent = label(row)
    const type = document.createElement('small')
    type.textContent = [kind(row), display(row.id), files.change(row)].filter(Boolean).join(' · ')
    const tag = document.createElement('span')
    flag(tag, row)
    b.append(name, type, tag)
    b.onclick = () => {
      current = row
      fill()
      el('asset').focus({ preventScroll: true })
      el('form').scrollIntoView({ block: 'nearest' })
    }
    visible.add(row)
    buttons.push(b)
  }
  list.replaceChildren(...buttons)
  el('empty').hidden = buttons.length > 0
  const total = desk.book.entries.length
  const bar = document.querySelector('progress')!
  bar.max = total
  bar.value = completed
  el('progress').textContent = completed + ' / ' + total
  el<HTMLButtonElement>('next').disabled = !Array.from(visible).some((row) => grade(row) !== 'recorded')
}
function headline() {
  el('material').textContent = kind(current) + ' · ' + display(current.id)
  el('asset').textContent = label(current)
  el('credit').textContent = t('release.credit') + ' · ' + (display(current.credit) || t('empty'))
  el('fingerprint').textContent = current.sha256 ?? t('unknown')
  files.describe(current)
  flag(el('state'), current)
}
function changed(reconsider = true) {
  if (reconsider && current.note.state === 'recorded') current.note.state = 'pending'
  decision.value = current.note.state
  files.dirty()
  index()
  flag(el('state'), current)
}
function fill() {
  decision.value = current.note.state
  expiry.value = current.note.expires
  for (const [field, node] of controls) node.value = current.note.details[field]
  headline()
  index()
}

function field(tag: Key, node: HTMLInputElement | HTMLTextAreaElement) {
  const wrap = document.createElement('label')
  const name = document.createElement('span')
  name.dataset.t = tag
  node.autocomplete = 'off'
  wrap.append(name, node)
  el('answers').append(wrap)
}
for (const key of fields) {
  const node = document.createElement('textarea')
  node.rows = 2
  node.maxLength = reviewLimits.answer
  node.id = 'answer-' + key
  node.oninput = () => {
    current.note.details[key] = node.value
    changed()
  }
  controls.set(key, node)
  field(`release.${key}`, node)
  if (key === 'term') {
    expiry.type = 'date'
    expiry.id = 'expiry'
    expiry.min = '0001-01-01'
    expiry.max = '9999-12-31'
    expiry.oninput = () => {
      if (expiry.validity.valid) {
        current.note.expires = expiry.value
        changed()
      } else expiry.reportValidity()
    }
    field('expires', expiry)
  }
}
decision.onchange = () => {
  current.note.state = decision.value as Decision
  changed(false)
}
el('next').onclick = () => {
  const entries = desk.book.entries
  const from = entries.indexOf(current)
  for (let j = 1; j <= entries.length; j++) {
    const row = entries[(j + from) % entries.length]
    if (visible.has(row) && grade(row) !== 'recorded') {
      current = row
      fill()
      el('form').scrollIntoView({ block: 'start' })
      el('asset').focus({ preventScroll: true })
      break
    }
  }
}
scope.maxLength = reviewLimits.scope
scope.oninput = () => {
  changeScope(desk.book, scope.value)
  changed(false)
}
find.oninput = index
filter.onchange = index
function translate() {
  const tag = locale.value as Locale
  desk.t = language(tag)
  document.documentElement.lang = tag
  document.title = t('app') + ' · ' + display(desk.book.title)
  for (const n of document.querySelectorAll<HTMLElement>('[data-t]'))
    n.textContent = t(n.dataset.t as Key)
  scope.placeholder = t('markets')
  find.placeholder = t('search')
  find.setAttribute('aria-label', t('search'))
  filter.setAttribute('aria-label', t('effective'))
  document.querySelector('progress')!.setAttribute('aria-label', t('progress'))
  filtersForBook()
  options(decision, decisions)
  files.refresh()
  fill()
}
locale.onchange = translate
el('work').textContent = display(desk.book.title)
el('build').textContent = [desk.book.version, desk.book.project, 'ProjectUltra ' + desk.book.engine]
  .filter(Boolean)
  .map(display)
  .join(' · ')
window.addEventListener('focus', () => {
  index()
  headline()
})
translate()
