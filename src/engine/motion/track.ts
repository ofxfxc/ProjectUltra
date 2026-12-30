/** @file 用同一个帧游标推进姿势、打击点、音效和转场。绘制只读取当前结果。 */
import { Animator, easeValue, type Keyframe, type Marker } from '../animation.ts'
import { Exclusive } from '../events/exclusive.ts'
import { Pipeline } from '../events/pipeline.ts'
import type { GameScope } from '../events/game-events.ts'
import { Channels } from './blend.ts'
import type { Pose, PoseOptions, Blend, PoseView, PlayRequest } from './model.ts'

type Fade<K extends string> = {
  start: Pose<K>
  elapsed: number
  duration: number
  ease: NonNullable<Keyframe[2]>
}

function validate(duration: number, ease: Keyframe[2]) {
  if (
    !Number.isFinite(duration) ||
    duration < 0 ||
    !ease ||
    !['linear', 'in', 'out', 'smooth', 'hold'].includes(ease)
  )
    throw RangeError('动画过渡无效')
}

/** @brief 可在动画中途打断并从当前混合姿势续接。临时偏移放在 effects 中，不累积到下一帧。 */
export class PoseTrack<K extends string = string> implements PoseView {
  readonly id: string
  readonly scope: GameScope
  readonly effects: Pipeline<Pose<K>, PoseTrack<K>>
  private readonly animator: Animator<Pose<K>>
  private readonly channels: Channels<K>
  private readonly playing = new Exclusive()
  private readonly stepping = new Exclusive()
  private transition?: Fade<K>
  private rate = 1
  private serial = 0

  constructor(owner: GameScope, options: PoseOptions<K>) {
    if (!options.id || owner.disposed) throw RangeError('无效动画轨道')
    this.id = options.id
    const clips = Object.fromEntries(
      Object.entries(options.clips).map(([id, c]) => [
        id,
        {
          ...c,
          frames: c.frames.map((f) => ({ ...f, value: Object.freeze({ ...f.value }) })),
        },
      ]),
    )
    this.animator = new Animator<Pose<K>>(clips, options.initial)
    this.channels = new Channels(this.animator.value, options.angles)
    for (const clip of Object.values(clips))
      for (const frame of clip.frames) this.channels.verify(frame.value)
    this.scope = owner.fork()
    this.effects = new Pipeline(this.scope, 'animation/' + this.id, (p) => this.channels.verify(p))
    try {
      options.snapshots?.bind(options.snapshotKey ?? 'pose/' + this.id, this, this.scope)
      if (options.phases)
        this.scope.on('simulation:step', ({ data }) => {
          if (options.phases!.includes(data.phase)) this.step(data.dt)
        })
    } catch (error) {
      this.scope.dispose()
      throw error
    }
  }
  get name() {
    return this.animator.name
  }
  get frame() {
    return this.animator.frame
  }
  get done() {
    return this.animator.done
  }
  get blending() {
    return !!this.transition
  }
  /** @brief 播放倍率，0 可暂停。 */
  get speed() {
    return this.rate
  }
  set speed(value: number) {
    if (!Number.isFinite(value) || value < 0) throw RangeError('播放倍率无效')
    this.rate = value
  }
  private base() {
    const a = this.animator
    const p = this.channels.mix(a.value, a.next, a.weight)
    const f = this.transition
    return f ? this.channels.mix(f.start, p, easeValue(f.elapsed / f.duration, f.ease)) : p
  }
  /** @brief 即时读取姿势。包含当前仍生效的临时修正，不触发标记。 */
  get pose(): Pose<K> {
    return this.effects.sample(this.base(), this)
  }

  /** @brief 切换片段，可设置持续时间、缓动与是否从头播放。 */
  play(name: string, blend: Blend = {}): boolean {
    if (this.scope.disposed) return false
    const { events } = this.scope
    const from = this.name
    if (name === from && !blend.restart) return false
    const request: PlayRequest = { ...blend, track: this, from, to: name }
    return this.playing.run(
      events,
      'PoseTrack.play',
      false,
      () =>
        events.request(
          'animation:before',
          request,
          ({ to, duration = 0, ease = 'smooth', restart }) => {
            if (this.scope.disposed || (to === from && !restart)) return false
            try {
              validate(duration, ease)
              const start = this.base()
              this.animator.play(to, true)
              this.transition = duration ? { start, elapsed: 0, duration, ease } : undefined
              this.serial++
              events.emit('animation:play', { track: this, from, to }, this.id)
              return true
            } catch (error) {
              this.scope.diagnostics.fault(
                'animation',
                this.id + '/play',
                error,
                this.scope.owner,
                events.current,
              )
              return false
            }
          },
          this.id,
        ) ?? false,
    )
  }
  /** @brief 在当前循环结束后切到新片段。 */
  queue(name: string) {
    if (this.scope.disposed) return
    if (this.done) this.play(name, { restart: true })
    else this.animator.queue(name)
  }

  /** @brief 按关键帧边界推进。标记回调可立刻打断当前动作，余下时间进入新动作。 */
  step(dt: number) {
    if (!Number.isFinite(dt) || dt < 0 || !Number.isFinite(dt * this.rate))
      throw RangeError('动画步长无效')
    if (this.scope.disposed || !this.rate) return
    this.stepping.run(this.scope.events, 'PoseTrack.step', undefined, () => this.advance(dt))
  }
  private advance(dt: number) {
    const { events } = this.scope
    let left = dt,
      first = true,
      count = 0,
      instant = 0
    while ((first || left > 1e-12) && this.rate && !this.scope.disposed) {
      instant = first ? instant + 1 : 0
      if (++count > 65536 || instant > 64) {
        this.scope.diagnostics.fault(
          'animation',
          this.id + '/step',
          '关键帧过多或重复切换',
          this.scope.owner,
          events.current,
        )
        break
      }
      const a = this.animator,
        was = a.name,
        ended = a.done,
        serial = this.serial
      const span = first ? 0 : Math.min(left, a.remaining / this.rate)
      const time = span * this.rate
      const marks = a.update(time)
      if (this.transition) {
        this.transition.elapsed += time
        if (this.transition.elapsed + 1e-10 >= this.transition.duration) this.transition = undefined
      }
      left = Math.max(0, left - span)
      if (was !== a.name) events.emit('animation:play', { track: this, from: was, to: a.name }, this.id)
      for (const mark of marks) {
        if (this.serial !== serial || this.scope.disposed) break
        this.cue(mark, dt - left)
      }
      if (this.serial === serial && !ended && a.done && !this.scope.disposed)
        events.emit('animation:end', { track: this, clip: a.name }, this.id)
      first = serial !== this.serial
      if (!first && a.done && !this.transition) break
    }
  }
  private cue(mark: Marker, at: number) {
    this.scope.events.emit('animation:cue', { ...mark, at, track: this }, this.id)
  }

  /** @brief 保存当前帧、播放倍率和未完成的姿势过渡。 */
  save() {
    const fade = this.transition
    return {
      version: 1,
      cursor: { ...this.animator.save() },
      speed: this.rate,
      fade: fade ? { ...fade, start: { ...fade.start } } : null,
    }
  }
  /** @brief 还原时不重放已经经过的关键帧。 */
  restore(data: unknown) {
    if (
      !data ||
      typeof data !== 'object' ||
      this.scope.disposed ||
      this.stepping.running ||
      this.playing.running
    )
      return false
    const { version, cursor, speed, fade } = data as ReturnType<PoseTrack<K>['save']>
    if (version !== 1 || !Number.isFinite(speed) || speed < 0) return false
    let next: Fade<K> | undefined
    if (fade !== null) {
      if (!fade || !Number.isFinite(fade.elapsed) || fade.elapsed < 0 || fade.elapsed >= fade.duration)
        return false
      try {
        validate(fade.duration, fade.ease)
        this.channels.verify(fade.start)
        next = {
          duration: fade.duration,
          elapsed: fade.elapsed,
          ease: fade.ease,
          start: Object.freeze({ ...fade.start }),
        }
      } catch {
        return false
      }
    }
    if (!this.animator.restore(cursor)) return false
    this.rate = speed
    this.transition = next
    this.serial++
    return true
  }
}
