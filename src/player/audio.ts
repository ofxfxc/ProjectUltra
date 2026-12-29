/** @file 共享的 Web Audio 播放器。用户手势触发前不会创建音频设备。 */
import { cooldown, effect, voiceBank, type Cue } from './sound/effects.ts'
import { playStep, tempo, type MusicScene } from './sound/music.ts'
import { mixer } from './sound/synth.ts'
export type { Cue, MusicScene }
export { voiceBank }

let context: AudioContext | undefined
let buses: ReturnType<typeof mixer> | undefined
let enabled = true
let paused = false
let scene: MusicScene = 'off'
let musicLevel = 0.62
let effectLevel = 0.86
let voiceLevel = 0.8
let timer: ReturnType<typeof setInterval> | undefined
let next = 0,
  step = 0
const last = new Map<Cue, number>()

function ready() {
  return enabled && !paused && context?.state === 'running'
}

function stopClock() {
  if (timer !== undefined) clearInterval(timer)
  timer = undefined
}

/** 只预约很短的未来时间。页面解冻时跳过积压的音符，避免集中补播。 */
function schedule() {
  if (!ready() || !context || !buses || scene === 'off') return
  const now = context.currentTime
  const seconds = 15 / tempo[scene]
  if (next < now) {
    step = (step + Math.floor((now - next) / seconds)) % 256
    next = now + 0.008
  }
  while (next < now + 0.11) {
    playStep(buses.score, scene, step, next)
    step = (step + 1) % 256
    next += seconds
  }
}

function sync() {
  if (!ready()) {
    stopClock()
    buses?.score.stop()
    buses?.effects.stop()
    buses?.dialogue.stop()
    voiceBank.reset()
    last.clear()
  } else if (scene !== 'off' && timer === undefined && context) {
    next = context.currentTime + 0.017
    schedule()
    timer = setInterval(schedule, 32)
  }
}

/** @brief 在键盘或指针的用户手势内调用。设备不可用或浏览器拒绝自动播放时继续静默运行。 */
export function unlock() {
  if (!enabled || typeof AudioContext === 'undefined') return
  try {
    if (!context || context.state === 'closed') {
      context = new AudioContext()
      buses = mixer(context)
      setMix(musicLevel, effectLevel, voiceLevel)
      context.onstatechange = sync
    }
    if (context.state !== 'running')
      void context
        .resume()
        .then(sync)
        .catch(() => {})
    else sync()
  } catch {
    // 预留下一次手势重新申请设备的机会。
    disposeAudio()
  }
}

/** @brief 开关配乐和音效。关闭时立即断开所有声音，返回切换后的开关状态。 */
export function toggleAudio(): boolean {
  enabled = !enabled
  if (enabled) {
    unlock()
    sfx('ok')
  } else sync()
  return enabled
}

/**
 * @brief 触发一次操作音或游戏事件音。高频重复事件由播放器限流。
 * @param cue 音效事件名。
 * @param voice 对白声库的非负整数 ID。
 */
export function sfx(cue: Cue, voice = 0): void {
  if (!ready() || !context || !buses) return
  const t = context.currentTime
  if (cue === 'talk') {
    if (voiceLevel > 0) voiceBank.play(buses.dialogue, t, voice)
    return
  }
  if (effectLevel === 0) return
  if (t - (last.get(cue) ?? -Infinity) < (cooldown[cue] ?? 0.022)) return
  last.set(cue, t)
  effect(buses.effects, t, cue)
}

/**
 * @brief 选择场景配乐，重复选择同一场景不会重新起奏。
 * @param value 战斗、地图、首领、安静场景或 off。可在首次手势前预选。
 */
export function music(value: MusicScene): void {
  if (scene === value) return
  stopClock()
  buses?.score.stop(0.12)
  scene = value
  step = 0
  sync()
}

/** @brief 暂停时停止发声并保留乐曲步号。恢复时从下一个十六分音符继续。 */
export function pauseAudio(value: boolean): void {
  if (value === paused) return
  paused = value
  sync()
}

/**
 * @brief 平滑调整三条独立总线的音量，超出范围自动限制。
 * @param music 配乐音量 0 至 1，默认 0.62。
 * @param sound 音效音量 0 至 1，默认 0.86。
 * @param dialogue 对白音量 0 至 1，调用时省略则跟随音效音量。
 */
export function setMix(music: number, sound: number, dialogue = sound): void {
  const clamp = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0)
  musicLevel = clamp(music)
  effectLevel = clamp(sound)
  voiceLevel = clamp(dialogue)
  buses?.dialogue.level(voiceLevel)
  buses?.score.level(musicLevel)
  buses?.effects.level(effectLevel)
}

/** @brief 宿主卸载最后一个播放器时释放共享设备、计时器和所有声音。 */
export function disposeAudio(): void {
  stopClock()
  buses?.effects.stop()
  buses?.dialogue.stop()
  buses?.score.stop()
  if (context) {
    context.onstatechange = null
    void context.close().catch(() => {})
  }
  context = undefined
  buses = undefined
  step = 0
  voiceBank.reset()
  last.clear()
  scene = 'off'
  paused = false
}
