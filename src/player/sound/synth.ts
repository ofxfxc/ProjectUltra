/** @file 在实时和离线 Web Audio 上下文中共用的合成器。 */

/** @brief 单个音色层。频率单位为赫兹，延迟、音长和起音单位为秒，声像范围为 -1 到 1。 */
export type Tone = readonly [
  wave: OscillatorType | 'noise' | 'chip',
  startHz: number,
  endHz: number,
  length: number,
  peak: number,
  delay?: number,
  pan?: number,
  attack?: number,
]

/** @brief 可调节的声部总线。对同时播放和已预约的音色层设定共同上限。 */
export class Bus {
  private readonly context: BaseAudioContext
  private readonly output: GainNode
  private readonly voices = new Map<AudioScheduledSourceNode, GainNode>()
  private readonly limit: number
  private noise?: AudioBuffer
  private chip?: PeriodicWave

  /** @brief 连接到指定混音节点。 */
  constructor(destination: AudioNode, limit: number) {
    this.context = destination.context
    this.output = this.context.createGain()
    this.output.connect(destination)
    this.limit = limit
  }

  /** @brief 平滑调节总线音量。 */
  level(value: number) {
    this.output.gain.setTargetAtTime(value, this.context.currentTime, 0.015)
  }

  /** @brief 返回单声道伪随机噪声，单个总线按需生成一次。 */
  private hiss() {
    if (!this.noise) {
      const rate = this.context.sampleRate
      const buffer = this.context.createBuffer(1, rate, rate)
      const samples = buffer.getChannelData(0)
      let seed = 9031
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        samples[i] = seed / 2147483648 - 1
      }
      this.noise = buffer
    }
    return this.noise
  }

  private release(source: AudioScheduledSourceNode) {
    source.onended = null
    source.disconnect()
    this.voices.get(source)?.disconnect()
    this.voices.delete(source)
  }

  /** @brief 预约一个滑音或噪声。使用短淡入和指数衰减，避免音符边缘的突变。 */
  play(time: number, tone: Tone) {
    const [wave, hz, end, length, peak, delay = 0, pan = 0, attack = 0.004] = tone
    const c = this.context
    const t = time + delay
    if (this.voices.size >= this.limit) {
      const oldest = this.voices.keys().next().value
      if (oldest) {
        oldest.stop()
        this.release(oldest)
      }
    }
    let source: AudioScheduledSourceNode
    let pitch: AudioParam
    const env = c.createGain()
    if (wave === 'noise') {
      const noise = c.createBufferSource()
      noise.buffer = this.hiss()
      noise.loop = true
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.68
      noise.connect(filter).connect(env)
      source = noise
      pitch = filter.frequency
    } else {
      const osc = c.createOscillator()
      if (wave === 'chip' || wave === 'custom') {
        this.chip ??= c.createPeriodicWave(
          new Float32Array(9),
          new Float32Array([0, 1, 0.49, 0.17, -0.06, -0.16, -0.09, 0.025, 0.055]),
        )
        osc.setPeriodicWave(this.chip)
      } else osc.type = wave
      osc.connect(env)
      source = osc
      pitch = osc.frequency
    }
    pitch.setValueAtTime(hz, t)
    if (end !== hz) pitch.exponentialRampToValueAtTime(end, t + length)
    const rise = Math.min(length * 0.4, attack)
    env.gain.value = 0
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(peak, t + rise)
    env.gain.exponentialRampToValueAtTime(0.0001, t + length)
    if (pan && c.createStereoPanner) {
      const stereo = c.createStereoPanner()
      stereo.pan.value = pan
      env.connect(stereo).connect(this.output)
    } else env.connect(this.output)
    source.onended = () => this.release(source)
    this.voices.set(source, env)
    source.start(t)
    source.stop(t + length)
  }

  /** @brief 清除未来音符，已起音的声部按指定秒数淡出。传入 0 时立即断开。 */
  stop(fade = 0) {
    const now = this.context.currentTime
    for (const [source, node] of this.voices) {
      if (fade > 0 && node.gain.value > 0) {
        const gain = node.gain
        const level = gain.value
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(level, now)
        gain.linearRampToValueAtTime(0, now + fade)
        source.stop(now + fade)
      } else {
        source.stop()
        this.release(source)
      }
    }
  }
}

/** @brief 创建独立的配乐与音效总线，共用轻压缩和输出余量。 */
export function mixer(context: BaseAudioContext, limit = 48) {
  const compressor = context.createDynamicsCompressor()
  compressor.threshold.value = -13
  compressor.knee.value = 9
  compressor.ratio.value = 6
  compressor.attack.value = 0.002
  compressor.release.value = 0.12
  const main = context.createGain()
  main.gain.value = 0.8
  compressor.connect(main).connect(context.destination)
  return { score: new Bus(compressor, limit), effects: new Bus(compressor, limit) }
}
