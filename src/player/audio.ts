/** @file Web Audio 合成的短促操作音效。无网络请求。 */

/** @brief 播放器接受的事件名称。 */
export type Cue = 'move' | 'ok' | 'pulse' | 'hit' | 'win'

let context: AudioContext | undefined
let enabled = true

/** @brief 在首次用户手势中初始化。拒绝音频权限时保留静音玩法。 */
export function unlock() {
  if (!enabled || typeof AudioContext === 'undefined') return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {
    enabled = false
  }
}

/** @brief 切换音效并返回切换后的开关状态。 */
export function toggleAudio() {
  enabled = !enabled
  if (enabled) {
    unlock()
    sfx('ok')
  }
  return enabled
}

const tones: Record<Cue, [number, number, number, OscillatorType]> = {
  move: [530, 696, 0.07, 'sine'],
  ok: [480, 760, 0.13, 'triangle'],
  pulse: [390, 1200, 0.32, 'sine'],
  hit: [190, 48, 0.18, 'sawtooth'],
  win: [350, 1520, 0.53, 'triangle'],
}

/** @brief 触发一次带快速起音和衰减的音效。 */
export function sfx(cue: Cue) {
  if (!enabled || !context || context.state !== 'running') return
  const [a, b, duration, type] = tones[cue]
  const time = context.currentTime
  const oscillator = context.createOscillator()
  const envelope = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(a, time)
  oscillator.frequency.exponentialRampToValueAtTime(b, time + duration)
  envelope.gain.setValueAtTime(0, time)
  envelope.gain.linearRampToValueAtTime(cue === 'hit' ? 0.045 : 0.095, time + 0.008)
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  oscillator.connect(envelope).connect(context.destination)
  oscillator.start(time)
  oscillator.stop(time + duration)
}
