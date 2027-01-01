/** @file 离线核对，不读取任意路径。用户选择的词典只保留在当前页内存。 */
import { display } from '../../../src/maker/publish/credits.ts'
import { language } from '../labels.ts'
import { context, el, node, quote, type Review } from './context.ts'
import { word, type Term } from './labels.ts'
import { fragments, indexScript, matchScript, maxFile, type Sample, type Script } from './match.ts'

const review: Review = JSON.parse(el('data').textContent!)
const rows = review.records,
  skip = fragments(rows)
const select = (id: string) => el<HTMLSelectElement>(id)
const button = (id: string) => el<HTMLButtonElement>(id)
const input = (id: string) => el<HTMLInputElement>(id)
const lang = select('lang')
const t = (key: Term) => word(key, lang.value)
const fields = ['language', 'room', 'stage'] as const
const matches = new Map<Sample, ReturnType<typeof matchScript>>()
let script: Script | undefined
let filtered = rows,
  focus = 0,
  error = false
const size = 10
const dropdowns = [...fields, 'same', 'source']
function readings() {
  const count = el('file')
  count.classList.toggle('error', error)
  count.textContent = error
    ? t('fail')
    : script
      ? display(script.project) + ' · ' + script.count + ' ' + t('rows')
      : t('note')
  el('kind').hidden = !script
  el('close').hidden = !script
}
function page() {
  const p = Math.floor(focus / size)
  const list = el('list')
  list.replaceChildren()
  el('count').textContent = filtered.length + ' / ' + rows.length + ' ' + t('rows')
  el('at').textContent = (filtered.length ? p + 1 : 0) + ' / ' + Math.ceil(filtered.length / size)
  button('prev').disabled = !p
  button('next').disabled = (p + 1) * size >= filtered.length
  el('detail').hidden = !filtered.length
  if (!filtered.length) {
    list.append(node('p', t('empty')))
    return
  }
  function show(index: number) {
    focus = index
    const row = filtered[index]
    const pending = script && !script.languages.has(row.language)
    context(row, review, t, matches.get(row), pending)
    for (const [i, b] of list.querySelectorAll('button').entries())
      b.setAttribute('aria-pressed', String(index === p * size + i))
  }
  for (let i = p * size; i < Math.min(filtered.length, (p + 1) * size); i++) {
    const r = filtered[i],
      hit = matches.get(r)
    const state = [r.language, r.room, r.stage, t(r.type), hit && t(hit.kind)]
      .filter(Boolean)
      .join(' · ')
    const b = document.createElement('button')
    b.append(node('time', r.at), node('b', quote(r)), node('small', display(state)))
    b.onclick = () => show(i)
    list.append(b)
  }
  show(focus)
  list.scrollTop = 0
}
function filter() {
  const term = input('find').value.toLowerCase().trim()
  const brief = input('brief').checked
  const source = select('source').value,
    kind = select('same').value
  const tests = fields.map((k) => [k, select(k).value] as const).filter(([, v]) => v)
  const keys = new Map<object, boolean>()
  filtered = rows.filter((r) => {
    if ((brief && skip.has(r)) || (source && r.type !== source) || tests.some(([k, v]) => r[k] !== v))
      return false
    const hit = matches.get(r)
    if (kind && hit?.kind !== kind) return false
    if (!term || r.text.toLowerCase().includes(term)) return true
    if (!hit?.keys.length) return false
    if (!keys.has(hit.keys))
      keys.set(
        hit.keys,
        hit.keys.some((x) => x.key.toLowerCase().includes(term)),
      )
    return keys.get(hit.keys)
  })
  focus = 0
  page()
}
function translate() {
  document.documentElement.lang = lang.value
  document.title = t('title') + ' · ' + display(review.title)
  el('stats').textContent = review.frames + ' ' + t('frames') + '　/　' + review.calls + ' ' + t('calls')
  for (const x of document.querySelectorAll<HTMLElement>('[data-t]'))
    x.textContent = t(x.dataset.t as Term)
  for (const id of dropdowns) {
    const box = select(id)
    box.options[0].text = t('any')
    if (id === 'same' || id === 'source')
      for (const opt of box.options) if (opt.value) opt.text = t(opt.value as Term)
  }
  readings()
  page()
}

function change(d?: Script, invalid = false) {
  script = d
  error = invalid
  matches.clear()
  if (script) for (const row of rows) matches.set(row, matchScript(script, row))
  select('same').value = ''
  readings()
  filter()
}
const source = input('script')
button('load').onclick = () => source.click()
button('close').onclick = () => change()
source.onchange = async () => {
  const file = source.files?.[0]
  source.value = ''
  if (!file) return
  button('load').disabled = button('close').disabled = true
  try {
    if (file.size > maxFile) throw Error()
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    change(indexScript(JSON.parse(raw)))
  } catch {
    change(undefined, true)
  } finally {
    button('load').disabled = button('close').disabled = false
  }
}
el('digest').textContent = review.html
el('name').textContent = display(review.title)
for (const k of dropdowns) {
  const options =
    k === 'source'
      ? ['draw', 'joined']
      : k === 'same'
        ? ['exact', 'line', 'other']
        : Array.from(new Set(rows.map((r) => r[k as (typeof fields)[number]])))
            .filter(Boolean)
            .sort()
  select(k).add(new Option('', ''))
  for (const opt of options) select(k).add(new Option(display(opt), opt))
  select(k).onchange = filter
}
lang.value = language(review.locale)
lang.onchange = translate
input('find').oninput = filter
input('brief').onchange = filter
button('clear').onclick = () => {
  for (const k of dropdowns) select(k).value = ''
  input('find').value = ''
  input('brief').checked = false
  filter()
}
function move(dir: number) {
  const next = (Math.floor(focus / size) + dir) * size
  if (next < 0 || next >= filtered.length) return
  focus = next
  page()
  const bar = el('count')
  if (bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: 'start' })
}
button('prev').onclick = () => move(-1)
button('next').onclick = () => move(1)
filter()
translate()
