/** @file 可分声部的原创配乐。乐谱在创作时一次校验，播放时只读取不可变的音色数据。 */
import type { Bus, Tone } from './synth.ts'

/** @brief 与内置配乐共用同一合成器，场景或事件可在下一步改变乐器音量。 */
export interface LoopOptions {
  /** @brief 每分钟的拍数，20 至 400。 */
  bpm: number
  /** @brief 包括前奏在内的总步数，1 至 8192。 */
  steps: number
  /** @brief 每拍切成几步。默认 4，可用 3 表示三连音，范围 1 至 16。 */
  division?: number
  /** @brief 从第几步开始循环，默认第 0 步。在这之前的前奏只播放一次。 */
  repeatFrom?: number
}
type Note = Readonly<{ part: string; tone: Tone }>
type Line = readonly Note[]
/** @brief 每个声部使用一个作者指定的名称，音长、延时和起音以秒计。 */
export type WriteTone = (step: number, part: string, ...tones: Tone[]) => void
/** @brief 可用作场景配乐的只读谱面。由 composeLoop 或 arrangeLoop 创建。 */
export interface SynthScore extends Readonly<Required<LoopOptions>> {
  /** @brief 每步的时长，单位为秒。 */
  readonly unit: number
  /** @brief 编译好的音色层，前奏与循环共用一条时间轴。 */
  readonly lines: readonly Line[]
  /** @brief 各个声部相对于原谱的音量，范围 0 至 1。 */
  readonly mix: Readonly<Record<string, number>>
}

const scores = new WeakSet<SynthScore>()
function seal(value: SynthScore) {
  scores.add(value)
  return Object.freeze(value)
}
export function isScore(value: unknown): value is SynthScore {
  return scores.has(value as SynthScore)
}
export function validateTone(tone: Tone) {
  const [wave, from, to, length, gain, delay = 0, pan = 0, attack = 0.004] = tone
  if (
    !['noise', 'custom', 'chip', 'sine', 'square', 'sawtooth', 'triangle'].includes(wave) ||
    ![from, to, length, gain, delay, pan, attack].every(Number.isFinite) ||
    from <= 0 ||
    to <= 0 ||
    length <= 0 ||
    gain < 0 ||
    gain > 1 ||
    delay < 0 ||
    Math.abs(pan) > 1 ||
    attack < 0
  )
    throw new RangeError('音色的波形、频率、时长、音量、声像或延迟无效')
}

/**
 * @brief 同步写入一首可循环的音乐，不需要音频设备。每次调用均创建一份独立的不可变乐谱。
 * @param options 速度、步数、每拍步数和循环起点。
 * @param write 接收排音函数和每步秒数。一个起音最多叠加 32 层，整首最多 32768 层。
 */
export function composeLoop(
  options: LoopOptions,
  write: (at: WriteTone, unit: number) => void,
): SynthScore {
  const { bpm, steps, division = 4, repeatFrom = 0 } = options
  if (
    !Number.isFinite(bpm) ||
    bpm < 20 ||
    bpm > 400 ||
    !Number.isInteger(steps) ||
    steps < 1 ||
    steps > 8192 ||
    !Number.isInteger(division) ||
    division < 1 ||
    division > 16 ||
    !Number.isInteger(repeatFrom) ||
    repeatFrom < 0 ||
    repeatFrom >= steps
  )
    throw RangeError('乐谱速度、长度、分拍或循环起点无效')
  const unit = 60 / bpm / division
  const lines = Array.from({ length: steps }, (): Note[] => [])
  const mix: Record<string, number> = Object.create(null)
  let count = 0,
    open = true
  const at: WriteTone = (step, part, ...tones) => {
    if (!open) throw new Error('乐谱已经写完')
    if (
      !Number.isInteger(step) ||
      step < 0 ||
      step >= steps ||
      typeof part !== 'string' ||
      !part.trim() ||
      part.length > 64
    )
      throw RangeError('无效的起音位置或声部名')
    if (!tones.length || lines[step].length + tones.length > 32 || count + tones.length > 32768)
      throw RangeError('乐谱声部数量超限')
    const notes = tones.map((tone) => {
      if (!Array.isArray(tone as unknown) || tone.length < 5 || tone.length > 8)
        throw RangeError('无效的音色层')
      const copy: Tone = Object.freeze([...tone] as const)
      validateTone(copy)
      if (copy[1] > 96000 || copy[2] > 96000 || copy[3] > 60 || (copy[5] ?? 0) > 60)
        throw RangeError('乐谱音色的频率、时长或延迟超限')
      return Object.freeze({ part, tone: copy })
    })
    mix[part] = 1
    count += notes.length
    lines[step].push(...notes)
  }
  try {
    const result: unknown = write(at, unit)
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      void Promise.resolve(result).catch(() => {})
      throw new TypeError('请同步编写配乐')
    }
  } finally {
    open = false
  }
  for (const row of lines) Object.freeze(row)
  return seal({
    bpm,
    steps,
    division,
    repeatFrom,
    unit,
    lines: Object.freeze(lines),
    mix: Object.freeze(mix),
  })
}

/** @brief 返回共用原时间轴的编配，未列出的声部维持原音量。切换编配时不中断节拍。 */
export function arrangeLoop(song: SynthScore, levels: Readonly<Record<string, number>>): SynthScore {
  if (!isScore(song)) throw TypeError('需要已编译的乐谱')
  const mix: Record<string, number> = Object.assign(Object.create(null), song.mix)
  for (const [name, level] of Object.entries(levels)) {
    if (!Object.hasOwn(mix, name) || !Number.isFinite(level) || level < 0 || level > 1)
      throw RangeError('声部不存在或音量无效 ' + name)
    mix[name] = level
  }
  return seal({ ...song, mix: Object.freeze(mix) })
}

/** @brief 推进包括一次性前奏在内的游标，跳过长时间挂起时遗漏的步。 */
export function advanceLoop(step: number, delta: number, steps: number, repeatFrom: number) {
  const n = step + delta
  return n < steps ? n : repeatFrom + ((n - steps) % (steps - repeatFrom))
}

export function playLoop(bus: Pick<Bus, 'play'>, song: SynthScore, step: number, time: number) {
  for (const { part, tone } of song.lines[step]) {
    const gain = song.mix[part]
    if (!gain || !tone[4]) continue
    if (gain === 1) bus.play(time, tone)
    else {
      const [wave, from, to, length, level, ...tail] = tone
      bus.play(time, [wave, from, to, length, level * gain, ...tail])
    }
  }
}
