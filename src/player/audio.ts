/** @file 共享的 Web Audio 播放器。用户手势触发前不会创建音频设备。 */
import { cooldown, effect, voiceBank, type Cue } from './sound/effects.ts'
import { playStep, tempo, isBand, sceneLoop, type MusicScene } from './sound/music.ts'
import { advanceLoop, isScore, playLoop, validateTone } from './sound/program.ts'
export {
  composeLoop,
  arrangeLoop,
  type SynthScore,
  type LoopOptions,
  type WriteTone,
} from './sound/program.ts'
import { mixer, type Tone } from './sound/synth.ts'
import {
  LoopCursor,
  recordings,
  validateEffect,
  validateTrack,
  type AudioEffect,
  type Score,
} from './sound/recordings.ts'
export {
  decodeAudio,
  setEffect,
  type AudioEffect,
  type AudioTrack,
  type Score,
} from './sound/recordings.ts'
export type { Cue, MusicScene, Tone }

/**
 * @brief 在音效总线上即时播放自己的合成音色层或录音，不占用内置事件名。
 * @details 整组校验通过后才安排第一个声部。设备未解锁、静音或暂停时返回 false。
 */
export function playEffect(source: readonly Tone[] | AudioEffect): boolean {
  if ('buffer' in source) validateEffect(source)
  else {
    if (!Array.isArray(source) || !source.length) throw new RangeError('需要至少一层音色')
    for (const tone of source) validateTone(tone)
  }
  if (!ready() || !context || !buses || !effectLevel) return false
  const t = context.currentTime
  if ('buffer' in source) buses.effects.sample(t, source.buffer, source.gain ?? 0.5, source.rate)
  else for (const tone of source) buses.effects.play(t, tone)
  return true
}
export { voiceBank }

let context: AudioContext | undefined
let buses: ReturnType<typeof mixer> | undefined
let enabled = true
let paused = false
let scene: Score = 'off'
const loop = new LoopCursor()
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
  const track = scene
  if (typeof track !== 'string' && !isScore(track)) return
  const now = context.currentTime
  const pattern = typeof track !== 'string'
  const seconds = pattern ? track.unit : 15 / tempo[track],
    steps = pattern ? track.steps : 256,
    repeatFrom = pattern ? track.repeatFrom : 0
  if (next < now) {
    step = advanceLoop(step, Math.floor((now - next) / seconds), steps, repeatFrom)
    next = now + 0.008
  }
  while (next < now + 0.11) {
    if (pattern) playLoop(buses.score, track, step, next)
    else playStep(buses.score, track, step, next)
    step = advanceLoop(step, 1, steps, repeatFrom)
    next += seconds
  }
}

function sync() {
  if (!ready()) {
    if (typeof scene !== 'string' && !isScore(scene) && context) loop.pause(scene, context.currentTime)
    stopClock()
    buses?.score.stop()
    buses?.effects.stop()
    buses?.dialogue.stop()
    voiceBank.reset()
    last.clear()
  } else if (typeof scene !== 'string' && !isScore(scene)) {
    if (context && buses) loop.start(buses.score, scene, context.currentTime)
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
  const clip = recordings.get(cue)
  if (clip) buses.effects.sample(t, clip.buffer, clip.gain ?? 0.5, clip.rate)
  else effect(buses.effects, t, cue)
}

/**
 * @brief 选择场景配乐，重复选择同一场景不会重新起奏。
 * @param value 内置曲名、off、分声部乐谱或已解码的循环音轨。可在首次手势前预选。
 */
export function music(value: Score): void {
  if (typeof value === 'string' && value !== 'off' && isBand(value)) value = sceneLoop(value)
  if (scene === value) return
  if (typeof value === 'string' && value !== 'off' && !Object.hasOwn(tempo, value))
    throw new TypeError('无效的场景音轨')
  // 同一时间轴的另一份编配仅影响此后调度的音符，已经起音的尾音自然衰减。
  if (isScore(value) && isScore(scene) && value.lines === scene.lines) {
    scene = value
    return
  }
  if (typeof value !== 'string' && !isScore(value)) {
    if (
      typeof scene !== 'string' &&
      !isScore(scene) &&
      scene.buffer === value.buffer &&
      scene.gain === value.gain &&
      scene.loopStart === value.loopStart &&
      scene.loopEnd === value.loopEnd
    )
      return
    validateTrack(value)
  }
  loop.reset()
  stopClock()
  buses?.score.stop(0.12)
  scene = typeof value === 'string' || isScore(value) ? value : { ...value }
  step = 0
  sync()
}

/** @brief 暂停时停止发声并保留乐曲步号。恢复时从下一步继续。 */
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
  loop.reset()
  recordings.clear()
  paused = false
}
