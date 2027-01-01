/** @file 同步帧回调与下一次浏览器刷新之间可能有排队和合成。单独显示每个间隔。 */
import { cadenceStats, type Cadence, type Intervals } from './cadence.ts'
import { ms } from './stats.ts'
import { delta } from './table.ts'
import type { Words } from './labels.ts'

const el = (name: string) => document.getElementById(name)!
const button = (name: string) => el(name) as HTMLButtonElement
const kinds = ['all', 'inside', 'cross'] as const
/** @brief 在连续卡顿之间导航，取严格早于或晚于所选帧的第一个长间隔。 */
export function adjacent(numbers: readonly number[], frame: number) {
  let start = 0,
    end = numbers.length
  while (start < end) {
    const mid = (start + end) >>> 1
    if (numbers[mid] < frame) start = mid + 1
    else end = mid
  }
  return { earlier: numbers[start - 1], later: numbers[numbers[start] === frame ? start + 1 : start] }
}

/** @brief 所有按钮跳到间隔的后一帧，同时显示当前回调前、后的间隔。 */
export function cadencePanel(cadence: Cadence, go: (n: number) => void) {
  const stats = cadenceStats(cadence)
  const starts = new Set(cadence.boundaries)
  const wrap = el('intervals')
  const gap = el('gap')
  const earlier = button('earlier'),
    later = button('later')
  function render(w: Words, before?: Intervals) {
    el('cadence').hidden = false
    wrap.replaceChildren()
    if (!stats.all) {
      wrap.textContent = w.noGaps
      return
    }
    for (const k of kinds) {
      const values = stats[k]
      if (!values) continue
      const prev = before?.[k]
      const card = document.createElement('div')
      const header = document.createElement('h3')
      header.textContent = w[k]
      card.append(header)
      function item(label: string, value: string, change?: string) {
        const row = document.createElement('div')
        const text = document.createElement('span')
        text.textContent = label
        const num = document.createElement('b')
        num.textContent = value
        row.append(text, num)
        if (change !== undefined) {
          const diff = document.createElement('small')
          diff.textContent = 'Δ ' + change
          row.append(diff)
        }
        card.append(row)
      }
      item(w.gaps, String(values.count))
      item(w.rate, values.averageHz === null ? '—' : values.averageHz + ' Hz')
      item('p95', ms(values.p95Us), prev ? delta(values.p95Us - prev.p95Us) : undefined)
      item(w.maxUs, ms(values.maxUs), prev ? delta(values.maxUs - prev.maxUs) : undefined)
      item(
        '> 25 ms',
        String(values.slow.length),
        prev ? String(values.slow.length - prev.slow.length) : undefined,
      )
      const peak = document.createElement('button')
      peak.textContent = w.gapPeak + ' #' + values.peak
      peak.onclick = () => go(values.peak)
      card.append(peak)
      wrap.append(card)
    }
  }
  function select(w: Words, frame: number) {
    const { gapUs } = cadence
    const { earlier: back, later: next } = adjacent(stats.all?.slow ?? [], frame)
    earlier.disabled = back === undefined
    later.disabled = next === undefined
    earlier.onclick = back === undefined ? null : () => go(back)
    later.onclick = next === undefined ? null : () => go(next)
    const describe = (n: number) =>
      n < 2 || n > gapUs.length ? '—' : ms(gapUs[n - 1]) + (starts.has(n) ? ' · ' + w.cross : '')
    gap.textContent = w.before + ' ' + describe(frame) + '\n' + w.after + ' ' + describe(frame + 1)
    gap.hidden = false
  }
  return { render, select }
}
