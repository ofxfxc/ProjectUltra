/** @file 离线文件合成。逐音符按确定次序相加，游戏仍直接使用浏览器的音频节点。 */
import { fillNoise, resonance } from '../../src/player/sound/timbre.ts'
import type { Tone } from '../../src/player/sound/synth.ts'
import { patches } from '../../src/player/sound/effects.ts'
import { playStep, tempo } from '../../src/player/sound/music.ts'
import { encodeWave, foldTail } from './wave.ts'
import { oscillator } from './oscillator.ts'

const rate = 44100
const noise = fillNoise(new Float32Array(rate))

/** @brief Web Audio 带通双二阶节。每次起音从同一噪声起点和静止的延时线开始。 */
function bandpass() {
  let index = 0,
    x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0
  return (_phase: number, hz: number) => {
    const x = noise[index++ % rate]
    const angle = (2 * Math.PI * hz) / rate
    const alpha = Math.sin(angle) / (2 * resonance)
    const y = (alpha * (x - x2) + 2 * Math.cos(angle) * y1 - (1 - alpha) * y2) / (1 + alpha)
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

/** @brief 立体声加法合成，时间以秒计。没有指定声像时，单声道原样复制给左右扬声器。 */
export class Recorder {
  readonly left: Float32Array
  readonly right: Float32Array
  constructor(frames: number) {
    this.left = new Float32Array(frames)
    this.right = new Float32Array(frames)
  }

  /** @brief 线性起音、指数衰减、指数滑音。按照乐谱的绝对时间定位，避免跨越小节累积舍入误差。 */
  play(time: number, tone: Tone) {
    const [type, hz, end, length, peak, delay = 0, pan = 0, attack = 0.004] = tone
    const signal = type === 'noise' ? bandpass() : oscillator(type, rate)
    const first = (time + delay) * rate
    const stop = Math.min(this.left.length, Math.ceil(first + length * rate))
    const rise = Math.min(length * 0.4, attack)
    const angle = ((pan + 1) * Math.PI) / 4
    const left = pan ? Math.cos(angle) : 1,
      right = pan ? Math.sin(angle) : 1
    const glide = Math.log(end / hz) / length
    const fade = Math.log(0.0001 / peak) / (length - rise)
    let phase = (hz * (Math.ceil(first) - first)) / rate
    for (let i = Math.ceil(first); i < stop; i++) {
      const t = (i - first) / rate
      const f = glide ? hz * Math.exp(glide * t) : hz
      const gain = peak * (t < rise ? t / rise : Math.exp((t - rise) * fade))
      const v = signal(phase, f) * gain
      this.left[i] += v * left
      this.right[i] += v * right
      phase += f / rate
    }
  }
}

/** @brief 每个音效独立合成。帧数覆盖最后一个有延迟的音色层。 */
export function renderEffect(id: keyof typeof patches) {
  const end = Math.max(...patches[id].map((tone) => tone[3] + (tone[5] ?? 0)))
  const bus = new Recorder(Math.ceil(end * rate))
  for (const layer of patches[id]) bus.play(0, layer)
  return encodeWave([bus.left, bus.right], rate)
}

/** @brief 录一个循环，结束时仍在发声的声部折回开头。 */
export function renderTrack(track: keyof typeof tempo) {
  const step = 15 / tempo[track]
  const frames = Math.round(256 * step * rate)
  const bus = new Recorder(2 * frames)
  for (let i = 0; i < 256; i++) playStep(bus, track, i, i * step)
  return encodeWave([foldTail(bus.left, frames), foldTail(bus.right, frames)], rate)
}
