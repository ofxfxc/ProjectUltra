/** @file 原创逐字人声短音。预合成带两组共振峰、爆破音和气流的轻量 PCM，复用短音缓冲。 */
import type { Bus } from './synth.ts'

/** @brief 每位说话者的声线，频率为 Hz，时间为秒，各配置独立生效。 */
export interface Voice {
  /** @brief 基频。 */
  pitch: number
  /** @brief 音节末尾与起音的音高比值。 */
  bend: number
  /** @brief 声道共振峰。 */
  formants: readonly [number, number]
  /** @brief 颗粒噪声的混合比例，0 至 1。 */
  breath: number
  /** @brief 单个音节的时长。 */
  length: number
  /** @brief 允许的最小音节起音间隔。 */
  interval: number
  /** @brief 数字颗粒的量化级数。 */
  steps: number
  /** @brief 最大振幅，0 至 1。 */
  gain: number
  /** @brief 可选的短促余响，依次为频率 Hz、混合强度 0~1、振幅衰减至 1/e 的秒数。 */
  ring?: readonly [hz: number, mix: number, decay: number]
}
function preset(
  pitch: number,
  bend: number,
  low: number,
  high: number,
  breath: number,
  length: number,
  interval: number,
  steps: number,
  gain = 0.18,
  ring?: Voice['ring'],
): Voice {
  return {
    pitch,
    bend,
    formants: [low, high],
    breath,
    length,
    interval,
    steps,
    gain,
    ...(ring && { ring }),
  }
}

/** @brief 0~7 沿用初版编号，8~15 加入纸张、钟铃、磁带和深水音色。 */
export const voices: readonly Voice[] = [
  preset(236, 1.12, 645, 1270, 0.05, 0.073, 0.041, 38, 0.16),
  preset(168, 0.8, 500, 1400, 0.13, 0.085, 0.059, 12),
  preset(342, 1.2, 850, 2380, 0.037, 0.069, 0.039, 48, 0.14),
  preset(106, 0.74, 329, 740, 0.18, 0.127, 0.075, 15, 0.215),
  preset(427, 0.92, 989, 1580, 0.044, 0.065, 0.037, 24, 0.14),
  preset(295, 1.46, 1150, 2580, 0.22, 0.056, 0.042, 7, 0.151),
  preset(194, 0.96, 966, 1890, 0.25, 0.095, 0.068, 10, 0.143),
  preset(148, 1.34, 691, 2070, 0.055, 0.121, 0.072, 20, 0.182),
  preset(222, 0.48, 815, 2670, 0.46, 0.057, 0.048, 10, 0.17, [511, 0.74, 0.016]),
  preset(128, 1.07, 420, 912, 0.068, 0.116, 0.072, 22, 0.197, [1286, 0.25, 0.033]),
  preset(531, 1.58, 1230, 3180, 0.129, 0.068, 0.044, 26, 0.124),
  preset(281, 0.88, 582, 1714, 0.02, 0.14, 0.076, 42, 0.175, [1333, 0.55, 0.092]),
  preset(375, 0.7, 991, 1930, 0.36, 0.078, 0.045, 8, 0.151),
  preset(268, 1.22, 703, 2133, 0.067, 0.088, 0.054, 38, 0.162),
  preset(187, 0.75, 428, 1311, 0.49, 0.134, 0.083, 11, 0.153, [935, 0.17, 0.013]),
  preset(89, 1.57, 242, 651, 0.109, 0.143, 0.081, 17, 0.226, [383, 0.31, 0.083]),
]

function validate(v: Voice) {
  const range = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi
  if (
    !range(v.pitch, 50, 1600) ||
    !range(v.bend, 0.25, 4) ||
    v.formants.length !== 2 ||
    v.formants.some((hz) => !range(hz, 80, 8000)) ||
    !range(v.breath, 0, 1) ||
    !range(v.length, 0.015, 0.6) ||
    !range(v.interval, 0.012, 2) ||
    !Number.isSafeInteger(v.steps) ||
    !range(v.steps, 2, 1024) ||
    !range(v.gain, 0, 1) ||
    (v.ring !== undefined &&
      (v.ring.length !== 3 ||
        !range(v.ring[0], 40, 8000) ||
        !range(v.ring[1], 0, 1) ||
        !range(v.ring[2], 0.001, 1)))
  )
    throw new RangeError('无效角色声线')
}

const inflection = [1, 0.94, 1.039, 1.09, 0.975, 1.018]
/** @brief 生成一枚单声道短音。只用确定性的数值运算，允许离线试听和自动化校验。 */
export function voicePCM(v: Voice, variant = 0, rate = 24000): Float32Array {
  validate(v)
  if (
    !Number.isSafeInteger(rate) ||
    rate < 8000 ||
    rate > 192000 ||
    !Number.isSafeInteger(variant) ||
    variant < 0
  )
    throw new RangeError('无效的语音采样参数')
  const n = variant % inflection.length
  const size = Math.round(rate * v.length)
  const out = new Float32Array(size)
  const base = v.pitch * inflection[n]
  // 短周期的声带激励叠加共振峰。各音节仅改变开口度，不改变角色身份。
  const f1 = v.formants[0] * [1, 0.82, 1.11, 0.72, 0.94, 1.03][n]
  const f2 = v.formants[1] * [1, 1.09, 0.92, 1.14, 0.89, 1.08][n]
  const harmonics = Math.max(1, Math.min(28, Math.floor((0.46 * rate) / (base * Math.max(1, v.bend)))))
  const weights = Array.from({ length: harmonics }, (_, k) => {
    const f = (k + 1) * base * (1 + v.bend) * 0.5
    const resonance = (center: number, width: number) =>
      Math.exp(-((f - center) ** 2) / (2 * width ** 2))
    return (
      (0.29 / (k + 1) +
        0.76 * resonance(f1, 135) +
        0.32 * resonance(f2, 202) +
        0.1 * resonance(f2 * 1.7, 210)) /
      Math.sqrt(k + 1)
    )
  })
  // 金属或木壳自身的共振频率固定，不受元音开合影响。超出当前采样带宽则省略。
  const ring = v.ring && v.ring[0] < rate / 2 ? v.ring : undefined
  let source = 1307 + n,
    prev = 0,
    phase = 0,
    peak = 0.001
  for (let i = 0; i < size; i++) {
    const t = i / rate,
      u = i / (size - 1)
    phase += (base * (1 + (v.bend - 1) * u + 0.054 * Math.sin(u * Math.PI * 2))) / rate
    let sum = 0
    for (let k = 0; k < weights.length; k++) sum += weights[k] * Math.sin(Math.PI * 2 * (k + 1) * phase)
    source = (Math.imul(source, 1664525) + 1013904223) >>> 0
    const noise = source / 2147483648 - 1
    const consonant = (noise - prev) * v.breath * (0.36 + 1.45 * Math.exp(-t * 220))
    prev = noise
    const gate = Math.min(1, t / 0.003, Math.max(0, (1 - u) * 4))
    const tail = ring ? Math.sin(2 * Math.PI * ring[0] * t) * ring[1] * Math.exp(-t / ring[2]) : 0
    const grit = Math.round(Math.tanh(1.62 * sum + consonant + tail) * v.steps) / v.steps
    out[i] = grit * gate * (1 - u) ** 1.2
    peak = Math.max(peak, Math.abs(out[i]))
  }
  const gain = v.gain / peak
  for (let i = 0; i < size; i++) out[i] *= gain
  return out
}

/** @brief 开发者录制的短音或多种音素，可以按字序轮播。 */
export interface RecordedVoice {
  samples: readonly AudioBuffer[]
  interval?: number
  gain?: number
  /** @brief 每个音节单独的播放速率，默认使用原速。 */
  rates?: readonly number[]
}

const validId = (id: number) => Number.isSafeInteger(id) && id >= 0

/** @brief 每个声库独立管理音色、语调循环、音节冷却和延迟合成的缓冲区。 */
export class VoiceBank {
  private readonly custom = new Map<number, Voice | RecordedVoice>()
  private readonly cache = new Map<number, AudioBuffer[]>()
  private last = -Infinity
  private owner?: Bus
  private voice = -1
  private syllable = 0

  /** @brief 注册一个合成音色或自有采样。相同编号再次注册时会替换旧音色。 */
  set(id: number, source: Voice | RecordedVoice) {
    if (!validId(id)) throw new RangeError('声线编号应为非负整数')
    if ('samples' in source) {
      const { samples, interval = 0.047, rates = [1], gain = 0.28 } = source
      if (
        !samples.length ||
        samples.some((s) => !s || !(s.duration > 0)) ||
        !Number.isFinite(interval) ||
        interval < 0.012 ||
        interval > 2 ||
        !rates.length ||
        rates.some((r) => !Number.isFinite(r) || r <= 0 || r > 4) ||
        !Number.isFinite(gain) ||
        gain < 0 ||
        gain > 1
      )
        throw new RangeError('无效语音片段')
      this.custom.set(id, { samples: [...samples], interval, rates: [...rates], gain })
    } else {
      validate(source)
      this.custom.set(id, {
        ...source,
        formants: [...source.formants],
        ...(source.ring && { ring: [...source.ring] }),
      })
    }
    this.cache.delete(id)
    if (this.voice === id) this.reset()
  }

  /** @brief 并行解码宿主传入的文件，不触发网络请求。全部成功后才替换现有声线。 */
  async decode(
    id: number,
    context: BaseAudioContext,
    files: readonly ArrayBuffer[],
    options: Omit<RecordedVoice, 'samples'> = {},
  ) {
    const samples = await Promise.all(files.map((file) => context.decodeAudioData(file.slice(0))))
    this.set(id, { ...options, samples })
  }

  /** @brief 明确区分已注册的声线与缺失时的默认音色，供作者工具预检。 */
  has(id: number) {
    return validId(id) && (this.custom.has(id) || id < voices.length)
  }

  /** @brief 删除覆盖，编号不属于内置声线时回到默认音色。 */
  remove(id: number) {
    this.custom.delete(id)
    this.cache.delete(id)
    if (this.voice === id) this.reset()
  }

  /** @brief 暂停或设备切换时清除节奏，不丢失作者注册的音色。 */
  reset() {
    this.last = -Infinity
    this.syllable = 0
    this.voice = -1
    this.owner = undefined
  }

  /** @brief 播放一个音节。限流期间返回 false，音节相位保持不变。 */
  play(bus: Bus, time: number, id: number): boolean {
    const key = this.has(id) ? id : 0
    const style = this.custom.get(key) ?? voices[key]
    if (!Number.isFinite(time) || time < 0) throw new RangeError('发音时间无效')
    if (bus !== this.owner || key !== this.voice || time < this.last || time - this.last > 0.38)
      this.reset()
    this.owner = bus
    if (time - this.last < (style.interval ?? 0.047)) return false
    if ('samples' in style) {
      const { samples, rates = [1], gain = 0.28 } = style
      bus.sample(
        time,
        samples[this.syllable % samples.length],
        gain,
        rates[this.syllable % rates.length],
      )
    } else {
      const variant = this.syllable % inflection.length
      const buffers = this.cache.get(key) ?? []
      buffers[variant] ??= bus.buffer(voicePCM(style, variant), 24000)
      this.cache.set(key, buffers)
      bus.sample(time, buffers[variant], 1)
    }
    this.last = time
    this.voice = key
    this.syllable++
    return true
  }
}
