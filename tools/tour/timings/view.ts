/** @file 独立报告界面。只接受工具生成的相对图片路径，绘制与统计均无外部依赖。 */
import { language } from '../labels.ts'
import { timecode } from '../report.ts'
import { comparison, inspect, type Baseline } from './inspect.ts'
import { budget, exceeded, ms, type Summary } from './stats.ts'
import type { Trace } from './trace.ts'
import { words, type Words } from './labels.ts'
import { table, delta } from './table.ts'
import { cadencePanel } from './panel.ts'
import { plot } from './plot.ts'

const el = (id: string) => document.getElementById(id)!
function write(id: string, value: string) {
  const node = el(id)
  node.textContent = value
  return node
}
const source = el('trace')
const data: Trace = JSON.parse(source.textContent!)
source.remove()
const lang = el('lang') as HTMLSelectElement
lang.value = language(data.locale)
let w: Words
write('name', data.title)
write('browser', 'Chromium ' + (data.browser ?? '—'))
write('html', data.html)
write('hash', data.trace)
if (data.error) write('error', data.error).hidden = false
el('empty').hidden = !!data.summary
el('live').hidden = !data.summary
const localize = data.summary ? main(data.summary) : undefined

function changeLanguage() {
  const current = language(lang.value)
  w = words[current]
  document.documentElement.lang = current
  if (data.diverged) write('error', w.diverged).hidden = false
  document.title = data.title + ' · ' + w.title
  for (const e of document.querySelectorAll<HTMLElement>('[data-t]'))
    e.textContent = w[e.dataset.t as keyof Words]
  localize?.()
}
lang.onchange = changeLanguage
changeLanguage()

function metrics(s: Summary, base?: Baseline) {
  const wrap = el('metrics')
  wrap.replaceChildren()
  const items: [string, keyof Summary, boolean][] = [
    [w.count, 'count', false],
    ['p50', 'p50Us', true],
    ['p95', 'p95Us', true],
    ['p99', 'p99Us', true],
    [w.maxUs, 'maxUs', true],
    [w.over, 'over', false],
  ]
  for (const [name, key, showMs] of items) {
    const cell = document.createElement('div'),
      title = document.createElement('span'),
      value = document.createElement('b')
    title.textContent = name
    value.textContent = String(showMs ? s[key] / 1000 : s[key])
    if (showMs) {
      const unit = document.createElement('small')
      unit.textContent = ' ms'
      value.append(unit)
    }
    cell.append(title, value)
    if (base) {
      const diff = document.createElement('small')
      diff.textContent = showMs
        ? 'Δ ' + delta(s[key] - base.summary[key])
        : 'Δ ' + (s[key] - base.summary[key])
      cell.append(diff)
    }
    wrap.append(cell)
  }
  if (data.limitUs !== undefined) {
    const over = exceeded(s, data.limitUs)
    const message = data.error ? w.partial : over ? w.failed : w.passed
    const node = write('limit', w.limit + ' ' + ms(data.limitUs) + ' · ' + message)
    node.classList.toggle('over', over || !!data.error)
    node.hidden = false
  }
}

function main(summary: Summary) {
  const slider = el('slider') as HTMLInputElement
  const link = el('shot') as HTMLAnchorElement
  const image = el('image') as HTMLImageElement
  const file = el('file') as HTMLInputElement
  const peak = data.sampleUs.indexOf(summary.maxUs) + 1
  let frame = peak,
    base: Baseline | undefined,
    bad = false,
    generation = 0
  slider.max = String(summary.count)
  write('duration', timecode(summary.count))
  const highlight = plot(el('plot') as HTMLCanvasElement, data.sampleUs, summary, seek)
  function locate(n: number) {
    seek(n)
    slider.focus({ preventScroll: true })
    el('timeline').scrollIntoView({ block: 'start' })
  }
  const fill = table(data, locate)
  const panel = data.cadence && cadencePanel(data.cadence, locate)
  function seek(n: number) {
    frame = n
    slider.value = String(n)
    const { cost, mark: m, scene: s, shot } = inspect(data, n)
    highlight(n)
    panel?.select(w, n)
    write('cursor', timecode(n))
    write('stamp', '#' + n + ' · ' + timecode(n))
    write('value', ms(cost)).classList.toggle('over', cost > budget)
    slider.setAttribute('aria-valuetext', '#' + n + ' · ' + ms(cost))
    write('delta', base ? 'Δ ' + delta(cost - base.sampleUs[n - 1]) : '').hidden = !base
    write('book', m.chapter || w.chapter + ' —')
    write('place', [s.room, s.stage, s.state].filter(Boolean).join('　/　'))
    write('operation', w.step + ' ' + m.step + '　·　' + m.keys)
    if (!shot || !/^(?:\d{3}|at-\d{1,6})\.png$/.test(shot.file)) {
      el('still').hidden = true
      return
    }
    const path = 'screens/' + shot.file
    if (image.getAttribute('src') !== path) {
      image.src = path
      link.href = path
    }
    const label = shot.replay ? w.replay : w.exact
    const caption =
      (shot.frame === n ? label : shot.replay ? w.nearest + ' · ' + label : w.nearest) +
      ' #' +
      shot.frame +
      (shot.title ? '　·　' + shot.title : '')
    image.alt = caption
    write('caption', caption)
  }
  function refresh() {
    metrics(summary, base)
    panel?.render(w, base?.intervals)
    seek(frame)
    fill(w, base)
    el('comparison').hidden = !!data.error
    el('clear').hidden = !base && !bad
    write(
      'compared',
      bad
        ? w.bad
        : base
          ? w.other + ' · Chromium ' + (base.browser ?? '—') + ' · HTML ' + base.html
          : '',
    )
  }
  el('jump').onclick = () => seek(peak)
  slider.oninput = () => seek(slider.valueAsNumber)
  el('choose').onclick = () => file.click()
  el('clear').onclick = () => {
    generation++
    bad = false
    base = undefined
    refresh()
  }
  file.onchange = async () => {
    const selected = file.files?.[0]
    if (!selected) return
    file.value = ''
    const id = ++generation
    try {
      if (selected.size > 64 * 1024 ** 2) throw Error('file')
      const raw = await selected.text()
      if (id !== generation) return
      base = comparison(data, JSON.parse(raw))
      bad = false
    } catch {
      if (id !== generation) return
      base = undefined
      bad = true
    }
    refresh()
  }
  return refresh
}
