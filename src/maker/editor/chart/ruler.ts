/** @file 波次刻度。实线为绝对时刻，虚线为事件发生的最早可能位置，白点是实际触发。 */
import type { Session } from '../state.ts'
import { el, hint, select, setText } from '../dom.ts'
import { earliest, snap, visibleSpan, type ChartBook } from './book.ts'
import type { Simulator } from './sim.ts'
import { bound, millis, title, type Translate } from './ui.ts'

export interface Timeline {
  tr: Translate
  focus: (i: number, seek: boolean) => void
  move: (index: number, n: number) => void
  seek: (ms: number) => void
}
type Row = ReturnType<typeof track>
function track(id: string) {
  const row = document.createElement('div')
  const name = document.createElement('button')
  const lane = document.createElement('div')
  const bar = document.createElement('button')
  const start = document.createElement('span')
  const real = document.createElement('i')
  const label = document.createElement('span')
  const badge = document.createElement('span')
  row.className = 'chart-track'
  row.dataset.cue = id
  name.className = 'track-title'
  lane.className = 'track-lane'
  bar.className = 'track-span'
  real.className = 'track-actual'
  start.className = 'track-at'
  label.className = 'track-name'
  badge.className = 'track-badge'
  name.append(badge, label)
  lane.append(bar, start, real)
  row.append(name, lane)
  return { row, name, lane, bar, start, real, label, badge }
}
function scale(ms: number) {
  const raw = ms / 6
  const power = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw) ?? ms
}
export function ruler(s: Session, b: ChartBook, ui: Timeline, signal: AbortSignal) {
  const rack = el('chart-score')
  const ruler = el('chart-ruler')
  const list = el('chart-rows')
  const beat = s.draft.waves[s.index].beat
  const rows = new Map<string, Row>()
  let total = b.chart.duration
  function quantum() {
    const n = Number(select('chart-snap').value)
    return n > 0 ? n : beat / -n
  }
  function scales() {
    const step = scale(total)
    const labels = []
    for (let n = 0; n < total * 0.975; n += step) {
      const tag = document.createElement('span')
      tag.style.left = (n / total) * 100 + '%'
      setText(tag, Number((n / 1000).toFixed(3)) + 's')
      labels.push(tag)
    }
    ruler.replaceChildren(...labels)
    rack.style.setProperty('--every', (step / total) * 100 + '%')
    rack.style.setProperty('--finish', (b.chart.duration / total) * 100 + '%')
  }
  function point(e: PointerEvent) {
    const rect = ruler.getBoundingClientRect()
    return bound((e.clientX - rect.left) / rect.width, 0, 1) * total
  }
  function scrub(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return
    const host = e.currentTarget as HTMLElement
    host.setPointerCapture(e.pointerId)
    ui.seek(point(e))
    host.onpointermove = (ev) => {
      if (host.hasPointerCapture(ev.pointerId)) ui.seek(point(ev))
    }
  }
  ruler.addEventListener('pointerdown', scrub, { signal })
  function bind(item: Row) {
    const index = () => b.chart.cues.findIndex((c) => c.id === item.row.dataset.cue)
    item.name.onclick = () => ui.focus(index(), true)
    item.lane.onpointerdown = (e) => {
      if (e.target === item.bar) return
      ui.focus(index(), false)
      scrub(e)
    }
    item.bar.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        ui.focus(index(), true)
        return
      }
      const left = e.key === 'ArrowLeft'
      if (!left && e.key !== 'ArrowRight') return
      e.preventDefault()
      const i = index()
      const c = b.chart.cues[i]
      ui.focus(i, false)
      const q = e.shiftKey ? 1 : quantum()
      ui.move(i, snap(c.at + (left ? -q : q), q, b.chart.duration - 1))
    }
    item.bar.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return
      const i = index()
      ui.focus(i, true)
      const from = b.chart.cues[i].at
      const start = e.clientX
      const factor = total / ruler.getBoundingClientRect().width
      const bar = item.bar
      bar.setPointerCapture(e.pointerId)
      b.split()
      bar.onpointermove = (ev) => {
        if (!bar.hasPointerCapture(ev.pointerId) || Math.abs(ev.clientX - start) < 2) return
        const ms = from + (ev.clientX - start) * factor
        ui.move(i, snap(ms, ev.shiftKey ? 1 : quantum(), b.chart.duration - 1))
      }
      bar.onlostpointercapture = () => {
        bar.onpointermove = null
        b.split()
      }
    }
  }
  function refresh() {
    const { cues } = b.chart
    for (const [id, r] of rows)
      if (!cues.some((c) => c.id === id)) {
        rows.delete(id)
        r.row.remove()
      }
    for (const [n, c] of cues.entries()) {
      let item = rows.get(c.id)
      if (!item) {
        item = track(c.id)
        rows.set(c.id, item)
        bind(item)
      }
      const { row, name, label, bar, badge, start } = item
      if (list.children[n] !== row) list.insertBefore(row, list.children[n] ?? null)
      row.dataset.kind = c.kind
      row.classList.toggle('muted', !c.enabled)
      row.classList.toggle('linked', !!c.when)
      const picked = b.index === n
      name.setAttribute('aria-pressed', String(picked))
      row.classList.toggle('picked', picked)
      setText(badge, c.when ? '↳' : String(n + 1).padStart(2, '0'))
      const heading = title(ui.tr, c)
      setText(label, heading)
      const onset = earliest(cues, c)
      const at = Math.min(onset, b.chart.duration)
      const length = Math.min(b.chart.duration - at, visibleSpan(c))
      const text = (c.when ? '+' : '') + millis(c.at)
      setText(start, text)
      hint(bar, heading + ' · ' + ui.tr(c.when ? 'delay' : 'at') + ' ' + c.at)
      hint(name, heading + ' / ' + c.id + ' · ' + ui.tr(c.kind))
      row.style.setProperty('--start', (at / total) * 100 + '%')
      row.style.setProperty('--span', (length / total) * 100 + '%')
      row.classList.toggle('late', at / total > 0.71)
      row.classList.toggle('dot', !length)
    }
    rack.style.setProperty('--finish', (b.chart.duration / total) * 100 + '%')
    el('chart-no-tracks').hidden = !!cues.length
  }
  function tick(sim: Simulator, ms: number) {
    if (total !== sim.length) {
      total = sim.length
      scales()
      refresh()
    }
    rack.style.setProperty('--needle', (ms / total) * 100 + '%')
    for (const [id, { real, row }] of rows) {
      const r = sim.events.get(id)
      const recent = !!r && ms - r.last < 150
      if (row.classList.contains('fired') !== recent) row.classList.toggle('fired', recent)
      if (real.hidden === !!r) real.hidden = !r
      if (r && real.dataset.ms !== String(r.last)) {
        real.dataset.ms = String(r.last)
        real.style.left = (r.last / total) * 100 + '%'
      }
    }
  }
  scales()
  function reveal() {
    const current = b.row && rows.get(b.row.id)?.row
    if (!current) return
    const y = current.offsetTop
    if (y < list.scrollTop) list.scrollTop = y
    if (y + current.offsetHeight > list.clientHeight + list.scrollTop)
      list.scrollTop = y + current.offsetHeight - list.clientHeight
  }
  signal.addEventListener(
    'abort',
    () => {
      ruler.onpointermove = null
      list.replaceChildren()
      rows.clear()
    },
    { once: true },
  )
  return { refresh, tick, quantum, reveal }
}
