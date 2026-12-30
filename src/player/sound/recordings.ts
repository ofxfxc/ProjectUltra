/** @file 自有录音的离线解码、动作音覆盖和含前奏的音乐循环。 */
import type { Cue } from './effects.ts'
import type { MusicScene } from './music.ts'
import type { SynthScore } from './program.ts'
import type { Bus } from './synth.ts'

/** @brief 已解码的场景音乐。从 0 开始播放，首遍结束后只循环指定区间，时间单位为秒。 */
export interface AudioTrack {
  readonly buffer: AudioBuffer
  /** @brief 相对配乐总线的音量，范围 0 至 1，默认 0.5。 */
  readonly gain?: number
  /** @brief 循环起点，默认 0。在此之前的前奏只播放一次。 */
  readonly loopStart?: number
  /** @brief 循环终点，默认取缓冲长度。 */
  readonly loopEnd?: number
}

/** @brief 预设场景名、静音、分声部乐谱或一段自有录音。 */
export type Score = MusicScene | AudioTrack | SynthScore

/** @brief 录制的动作音。gain 为 0 至 1 的音量，rate 为 0.125 至 4 的播放倍率。 */
export type AudioEffect = Readonly<{ buffer: AudioBuffer; gain?: number; rate?: number }>

/**
 * @brief 解码构建时内联的音频或本地文件的二进制数据，不请求网络或启动实时播放设备。
 * @param input 音频文件的 Uint8Array、ArrayBuffer 或 Base64 数据 URL。浏览器需要支持其编码。
 * @param decoder 可复用宿主已有的解码上下文，默认使用 48 kHz 离线设备。
 */
export async function decodeAudio(
  input: ArrayBuffer | Uint8Array | string,
  decoder?: BaseAudioContext,
): Promise<AudioBuffer> {
  let bytes: ArrayBuffer
  if (typeof input === 'string') {
    const prefix = /^data:(?:audio\/[\w.+-]+|application\/(?:ogg|octet-stream));base64,/i.exec(input)
    if (!prefix) throw TypeError('需要内嵌的 Base64 音频')
    const data = atob(input.slice(prefix[0].length))
    const buffer = new Uint8Array(data.length)
    for (let i = 0; i < data.length; i++) buffer[i] = data.charCodeAt(i)
    bytes = buffer.buffer
  } else bytes = input instanceof Uint8Array ? new Uint8Array(input).buffer : input.slice(0)
  if (!bytes.byteLength) throw new RangeError('音频文件为空')
  const context = decoder ?? new OfflineAudioContext(1, 1, 48000)
  return context.decodeAudioData(bytes)
}

function check(clip: AudioTrack | AudioEffect) {
  const gain = clip.gain ?? 0.5
  if (
    !clip.buffer ||
    !Number.isFinite(clip.buffer.duration) ||
    clip.buffer.duration <= 0 ||
    !Number.isFinite(gain) ||
    gain < 0 ||
    gain > 1
  )
    throw new RangeError('无效的声音缓冲或音量')
}

export const recordings = new Map<Exclude<Cue, 'talk'>, AudioEffect>()
/**
 * @brief 用已解码的录音替换一个事件音，仍由音效总线控制。对话音请使用 voiceBank。
 * @param cue 事件 ID，例如 step。
 * @param clip 省略时恢复该事件自带的合成音。
 */
export function setEffect(cue: Exclude<Cue, 'talk'>, clip?: AudioEffect) {
  if (clip === undefined) {
    recordings.delete(cue)
    return
  }
  validateEffect(clip)
  recordings.set(cue, { ...clip })
}

export function validateEffect(clip: AudioEffect) {
  check(clip)
  const rate = clip.rate ?? 1
  if (!Number.isFinite(rate) || rate < 0.125 || rate > 4) throw RangeError('无效的播放倍率')
}

export function validateTrack(track: AudioTrack) {
  check(track)
  const start = track.loopStart ?? 0,
    end = track.loopEnd ?? track.buffer.duration
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end > track.buffer.duration ||
    start >= end ||
    (end - start) * track.buffer.sampleRate < 0.999999
  )
    throw new RangeError('音乐循环区间须在缓冲范围内且至少包含一个采样点')
}

/** @brief 音乐时钟与输出分离。重复同步不会叠音，静音和暂停期间不积累时间。 */
export class LoopCursor {
  private started?: number
  private offset = 0
  start(bus: Bus, track: AudioTrack, now: number) {
    if (this.started !== undefined) return
    bus.loop(
      now,
      track.buffer,
      track.gain ?? 0.5,
      this.offset,
      track.loopStart ?? 0,
      track.loopEnd ?? track.buffer.duration,
    )
    this.started = now
  }
  pause(track: AudioTrack, now: number) {
    if (this.started === undefined) return
    const start = track.loopStart ?? 0,
      end = track.loopEnd ?? track.buffer.duration
    const elapsed = this.offset + Math.max(0, now - this.started)
    this.offset = elapsed < end ? elapsed : start + ((elapsed - end) % (end - start))
    this.started = undefined
  }
  reset() {
    this.started = undefined
    this.offset = 0
  }
}
