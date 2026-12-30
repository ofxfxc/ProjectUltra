/** @file 角色、道具和地图事件共用的无渲染动画时钟。时间单位是秒。 */

/** @brief 单个关键姿势。值可以是图集帧号、姿势名或任意自定义数据。 */
export interface KeyPose<T> {
  value: T
  duration: number
  /** @brief 数值姿势到下一帧的过渡，默认线性。离散帧仍按 duration 切换。 */
  ease?: Keyframe[2]
  /** @brief 进入此帧时只触发一次，例如脚步或击打。 */
  cue?: string
}

/** @brief 片段默认只播放一次并保持末帧，next 可以自动衔接待机或收招。 */
export interface Clip<T> {
  frames: readonly KeyPose<T>[]
  repeat?: number | 'loop'
  pingPong?: boolean
  next?: string
}

/** @brief 可保存的动画游标，不包含图像或回调函数。 */
export interface AnimationCursor {
  name: string
  step: number
  elapsed: number
  cycles: number
  done: boolean
  entering: boolean
  queued?: string
}

/** @brief 动画进入带标记的关键帧时产生的信号。at 是该标记在本次更新内的相对秒数。 */
export interface Marker {
  clip: string
  frame: number
  cue: string
  at: number
}

/** @brief 循环采样区间跨过的帧标记。turn 是此处首次被跨过的总圈数，count 合并同一位置的多次经过。 */
export interface CycleCue {
  clip: string
  frame: number
  cue: string
  turn: number
  count: number
}
type Compiled<T> = {
  cues: { offset: number; cue: string; frame: number }[]
  frames: readonly KeyPose<T>[]
  order: number[]
  ends: number[]
  repeat: number
  next?: string
}
const fresh = (name: string): AnimationCursor => ({
  name,
  step: 0,
  elapsed: 0,
  cycles: 0,
  done: false,
  entering: true,
})

/** @brief 每个角色各自持有动画状态。以帧时长推进，低帧率跨越多个标记也不会漏发。 */
export class Animator<T> {
  private readonly clips = new Map<string, Compiled<T>>()
  private cursor: AnimationCursor
  /** @brief 创建并校验动画字典，拒绝无效持续时间和无法衔接的片段。 */
  constructor(clips: Readonly<Record<string, Clip<T>>>, initial: string) {
    for (const [name, clip] of Object.entries(clips)) {
      const frames = clip.frames.map((f) => ({ ...f }))
      if (
        !name ||
        !frames.length ||
        frames.some(
          (f) =>
            !Number.isFinite(f.duration) ||
            f.duration < 0.0001 ||
            (f.ease !== undefined && !['hold', 'linear', 'smooth', 'in', 'out'].includes(f.ease)),
        )
      )
        throw new RangeError('无效动画帧 ' + name)
      const repeat = clip.repeat === 'loop' ? Infinity : (clip.repeat ?? 1)
      if (clip.repeat !== 'loop' && (!Number.isSafeInteger(repeat) || repeat < 1))
        throw new RangeError('无效播放次数 ' + name)
      const order = frames.map((_, i) => i)
      if (clip.pingPong) order.push(...order.slice(1, -1).reverse())
      if (clip.next !== undefined && !Object.hasOwn(clips, clip.next))
        throw new RangeError('未知的后继动画 ' + clip.next)
      let duration = 0
      const ends = order.map((i) => {
        const end = duration + frames[i].duration
        if (!Number.isFinite(end) || end <= duration) throw new RangeError('动画总时长超出精度 ' + name)
        return (duration = end)
      })
      const cues: Compiled<T>['cues'] = []
      for (let i = 0; i < order.length; i++) {
        const frame = order[i]
        const cue = frames[frame].cue
        if (cue) cues.push({ frame, cue, offset: i ? ends[i - 1] / duration : 0 })
      }
      this.clips.set(name, { frames, order, ends, repeat, cues, next: clip.next })
    }
    this.require(initial)
    this.cursor = fresh(initial)
  }

  /**
   * @brief 按完整周期数查询 (from, to] 经过的标记。传 undefined 表示从第一次落地的第 0 帧开始。
   * @details 使用帧时长和往返顺序。将片段视为循环，不跟随 next，不改动游标。按首次经过顺序返回。
   * 即使一次跨过很多圈，输出也不会超过一个周期所含的标记数。
   */
  cycleCues(name: string, from: number | undefined, to: number): CycleCue[] {
    if (
      !Number.isFinite(to) ||
      to < 0 ||
      to >= Number.MAX_SAFE_INTEGER ||
      (from !== undefined && (!Number.isFinite(from) || from < 0 || from > to))
    )
      throw RangeError('animation.cycle')
    const { cues } = this.require(name)
    const hits: CycleCue[] = []
    // 以左开右闭的区间计数。按完整周期合并，避免大步长时逐圈追赶。
    for (const { offset, cue, frame } of cues) {
      const first = from === undefined ? 0 : Math.floor(from - offset + 1e-10) + 1
      const count = Math.floor(to - offset + 1e-10) - first + 1
      if (count > 0) hits.push({ clip: name, frame, cue, turn: first + offset, count })
    }
    return hits.sort((a, b) => a.turn - b.turn)
  }

  private require(name: string) {
    const clip = this.clips.get(name)
    if (!clip) throw new RangeError('未知动画 ' + name)
    return clip
  }

  /** @brief 当前片段 ID。 */
  get name() {
    return this.cursor.name
  }
  /** @brief 当前帧在原片段里的下标。 */
  get frame() {
    return this.require(this.name).order[this.cursor.step]
  }
  /** @brief 当前图像、姿势名或自定义值。 */
  get value() {
    return this.require(this.name).frames[this.frame].value
  }
  /** @brief 当前帧剩余秒数。停在末帧时返回 Infinity。 */
  get remaining() {
    return this.done
      ? Infinity
      : this.require(this.name).frames[this.frame].duration - this.cursor.elapsed
  }
  /** @brief 下一个真实播放值，考虑往返、重复、排队和片段衔接。 */
  get next(): T {
    const clip = this.require(this.name)
    const index = clip.order[this.cursor.step + 1]
    if (index !== undefined) return clip.frames[index].value
    const follow = this.cursor.queued ?? (this.cursor.cycles + 1 >= clip.repeat ? clip.next : this.name)
    return follow !== undefined ? this.require(follow).frames[0].value : this.value
  }
  /** @brief 当前帧到下一帧的缓动比例，适用于位置、角度、透明度等。 */
  get weight() {
    return easeValue(this.progress, this.require(this.name).frames[this.frame].ease)
  }

  /** @brief 当前片段是否已结束且没有后继。 */
  get done() {
    return this.cursor.done
  }
  /** @brief 当前帧内进度，范围 0 至 1。 */
  get progress() {
    return this.cursor.elapsed / this.require(this.name).frames[this.frame].duration
  }

  /**
   * @brief 按绝对时间只读采样一个片段，可用于多人共享图集、暂停和倒带。
   * @param name 片段 ID。
   * @param seconds 从片段开始计算的秒数。负数取首帧，有限次数播完后取末帧。
   * @return 当前帧的值。此方法不发送标记、不改变游标，也不沿 next 跨片段播放。
   */
  sample(name: string, seconds: number): T {
    if (!Number.isFinite(seconds)) throw new RangeError('采样时间必须是有限数值')
    const { ends, order, frames, repeat } = this.require(name)
    const length = ends[ends.length - 1]
    const time = Math.max(0, seconds)
    if (time + 1e-10 >= length * repeat) return frames[order[order.length - 1]].value
    const elapsed = (time + 1e-10) % length
    let left = 0,
      right = ends.length - 1
    while (left < right) {
      const mid = (left + right) >>> 1
      if (elapsed < ends[mid]) right = mid
      else left = mid + 1
    }
    return frames[order[left]].value
  }

  /** @brief 立即切换。连续设置相同的状态不会每帧重启动画。 */
  play(name: string, restart = false) {
    this.require(name)
    if (restart || name !== this.name) this.cursor = fresh(name)
  }

  /** @brief 在本次循环结束时切换到指定片段，即使当前是无限循环。 */
  queue(name: string) {
    this.require(name)
    if (this.done) this.play(name, true)
    else this.cursor.queued = name
  }

  /** @brief 推进时钟。返回本次经过的标记，不在动画内部播放声音或改动游戏状态。 */
  update(dt: number): Marker[] {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('无效的动画时长')
    const result: Marker[] = []
    let left = dt
    // 极端输入可能使浮点减法无法向前推进，拒绝丢失时间或无限生成标记。
    let transitions = 0
    const previous = this.save()
    while (!this.done) {
      if (++transitions > 1_000_000) {
        this.cursor = previous
        throw new RangeError('单次动画更新跨越过多关键帧')
      }
      const c = this.cursor
      const clip = this.require(c.name)
      const i = clip.order[c.step],
        pose = clip.frames[i]
      if (c.entering) {
        c.entering = false
        if (pose.cue) result.push({ clip: c.name, frame: i, cue: pose.cue, at: dt - left })
      }
      const remaining = pose.duration - c.elapsed
      if (left + 1e-10 < remaining) {
        c.elapsed += left
        break
      }
      if (left > 0 && left - remaining === left) {
        this.cursor = previous
        throw new RangeError('动画步长超过数值精度')
      }
      left = Math.max(0, left - remaining)
      if (c.step + 1 < clip.order.length) c.step++
      else {
        c.cycles++
        const next = c.queued ?? (c.cycles >= clip.repeat ? clip.next : undefined)
        if (next !== undefined) {
          this.cursor = fresh(next)
          continue
        }
        if (c.cycles === clip.repeat) {
          c.done = true
          c.elapsed = pose.duration
          break
        }
        c.step = 0
      }
      c.elapsed = 0
      c.entering = true
    }
    return result
  }

  /** @brief 记录进度，支持在相邻两帧之间保存。 */
  save(): AnimationCursor {
    return { ...this.cursor }
  }

  /** @brief 校验动画游标，非法输入不会覆盖当前状态。 */
  restore(state: unknown): boolean {
    if (!state || typeof state !== 'object') return false
    const { name, step, elapsed, cycles, done, entering, queued } = state as AnimationCursor
    const clip = this.clips.get(name)
    if (
      !clip ||
      !Number.isSafeInteger(step) ||
      step < 0 ||
      step >= clip.order.length ||
      !Number.isFinite(elapsed) ||
      elapsed < 0 ||
      !Number.isSafeInteger(cycles) ||
      cycles < 0 ||
      typeof done !== 'boolean' ||
      typeof entering !== 'boolean' ||
      (queued !== undefined && !this.clips.has(queued))
    )
      return false
    const duration = clip.frames[clip.order[step]].duration
    if (
      done
        ? cycles !== clip.repeat ||
          elapsed !== duration ||
          step !== clip.order.length - 1 ||
          entering ||
          !!queued ||
          !!clip.next
        : cycles >= clip.repeat || elapsed >= duration || (entering && elapsed !== 0)
    )
      return false
    this.cursor = {
      name,
      step,
      elapsed,
      cycles,
      done,
      entering,
      ...(queued !== undefined ? { queued } : {}),
    }
    return true
  }
}

/** @brief 数值关键帧，ease 作用于从该帧至下一帧的片段。 */
export type Keyframe = readonly [
  at: number,
  value: number,
  ease?: 'linear' | 'hold' | 'in' | 'out' | 'smooth',
]

/** @brief 将 0 到 1 的帧内进度按给定曲线映射到插值权重。 */
export function easeValue(t: number, ease: Keyframe[2] = 'linear') {
  if (t >= 1) return 1
  if (t <= 0 || ease === 'hold') return 0
  if (ease === 'in') return t * t
  if (ease === 'out') return t * (2 - t)
  if (ease === 'smooth') return t * t * (3 - 2 * t)
  return t
}

/** @brief 编译可任意采样的关键帧曲线。首尾固定，适合后坐力、镜头和过场。 */
export function curve(...keys: Keyframe[]) {
  if (
    !keys.length ||
    keys.some(
      ([at, value], i) =>
        !Number.isFinite(at) || !Number.isFinite(value) || (i > 0 && at <= keys[i - 1][0]),
    )
  )
    throw new RangeError('关键帧必须按时间递增')
  return (time: number) => {
    if (time <= keys[0][0]) return keys[0][1]
    for (let i = 1; i < keys.length; i++) {
      const [end, to] = keys[i]
      if (time > end) continue
      if (time === end) return to
      const [start, from, ease] = keys[i - 1]
      const t = (time - start) / (end - start)
      const v = easeValue(t, ease)
      return from + (to - from) * v
    }
    return keys.at(-1)![1]
  }
}
