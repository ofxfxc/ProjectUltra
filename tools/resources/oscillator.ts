/** @file 只用于导出。按 Web Audio 1.1 的 Oscillator Coefficients 生成带限波表。 */
import { partials } from '../../src/player/sound/timbre.ts'
import type { Tone } from '../../src/player/sound/synth.ts'

type Wave = Exclude<Tone[0], 'noise'>
const size = 4096
const bins = 4
const octaves = Math.log2(size / 2)
const cycle = Float64Array.from({ length: size }, (_, i) => Math.sin((2 * Math.PI * i) / size))
const tables = new Map<Wave, Float32Array[]>()

function amplitude(type: Wave, k: number): number {
  const a = Math.PI * k
  switch (type) {
    case 'square':
      return k % 2 ? 4 / a : 0
    case 'triangle':
      return k % 2 ? (k % 4 === 1 ? 8 : -8) / (a * a) : 0
    case 'sawtooth':
      return (k % 2 ? 2 : -2) / a
    case 'chip':
    case 'custom':
      return partials[k] ?? 0
    case 'sine':
      return +(k === 1)
  }
}

/** @brief 分段累加正弦级数，四分之一倍频程一个上限。所有表使用同一个峰值归一化。 */
function build(type: Wave) {
  const result: Float32Array[] = []
  const sum = new Float64Array(size)
  let partial = 0
  for (let i = 0; i <= octaves * bins; i++) {
    const last = Math.min(size / 2 - 1, Math.floor(2 ** (i / bins)))
    let changed = false
    while (partial < last) {
      const scale = amplitude(type, ++partial)
      if (!scale) continue
      changed = true
      for (let n = 0; n < size; n++) sum[n] += cycle[(n * partial) & (size - 1)] * scale
    }
    result.push(changed ? new Float32Array(sum) : result[result.length - 1])
  }
  let peak = 0
  for (const v of sum) peak = Math.max(peak, Math.abs(v))
  for (const samples of new Set(result)) for (let i = 0; i < size; i++) samples[i] /= peak
  tables.set(type, result)
  return result
}

function lookup(data: Float32Array, x: number) {
  const left = Math.floor(x)
  const a = data[left & (size - 1)],
    b = data[(left + 1) & (size - 1)]
  return a + (b - a) * (x - left)
}

/** @brief 输出单声道振荡器。相位单位是周期。最高倍频不超过奈奎斯特频率，滑音跨区时混合两张波表。 */
export function oscillator(type: Wave, rate: number) {
  const bank = tables.get(type) ?? build(type)
  let previous = 0,
    weight = 0
  let low = bank[0],
    high = low
  return (phase: number, hz: number) => {
    if (hz >= rate / 2) return 0
    if (hz !== previous) {
      const index = Math.min(bank.length - 1, Math.log2(rate / (hz * 2)) * bins)
      const top = Math.floor(index)
      low = bank[Math.max(0, top - 1)]
      high = bank[top]
      weight = index - top
      previous = hz
    }
    const x = phase * size
    const base = lookup(low, x)
    return low === high ? base : base + (lookup(high, x) - base) * weight
  }
}
