import { synchronous } from './events/diagnostics.ts'

/** @brief 一个画面轨道。at 与 duration 均以秒为单位，重叠轨道按声明顺序合成。 */
export interface Track<T> {
  at: number
  duration: number
  /** @brief 轨道开始时触发一次音效等瞬时表现。跳过演出时不补发。 */
  enter?: () => void
  /** @brief 采样当前画面，progress 范围为 [0,1)，elapsed 为本轨已播放秒数。 */
  draw?: (target: T, progress: number, elapsed: number) => void
}

/**
 * @brief 纯时间驱动的演出。通过泛型传入渲染目标，不依赖 Canvas。
 * @details 可以同时叠加背景、镜头、角色和字幕。剧情进度应写在台词事件中，以允许安全跳过。
 */
export class Cutscene<T> {
  private readonly tracks: readonly Track<T>[]
  private readonly events: readonly Track<T>[]
  private clock = 0
  private next = 0
  readonly duration: number

  /** @brief 每次播放新建实例，不共享计时或音效状态。 */
  constructor(...tracks: Track<T>[]) {
    let duration = 0
    for (const track of tracks) {
      const end = track.at + track.duration
      if (!Number.isFinite(end) || track.at < 0 || track.duration <= 0) throw RangeError('演出时间无效')
      duration = Math.max(duration, end)
    }
    this.tracks = tracks
    this.events = tracks.filter((track) => track.enter).sort((a, b) => a.at - b.at)
    this.duration = duration
  }

  /** @brief 已播放秒数，宿主可以连同场景 ID 一起保存。 */
  get elapsed() {
    return this.clock
  }

  /** @brief 定位到指定位置，之前的音效不会重放。超出时长则定位至终点。 */
  seek(time: number) {
    if (!Number.isFinite(time) || time < 0) throw new RangeError('无效演出时间')
    this.clock = Math.min(this.duration, time)
    this.next = 0
    while (this.next < this.events.length && this.events[this.next].at <= this.clock) this.next++
  }

  /** @brief 是否已经结束。 */
  get done() {
    return this.clock >= this.duration
  }

  /** @brief 按顺序触发跨过的事件。首次传入 0 可触发开场音。 */
  update(dt: number) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('演出步长无效')
    if (this.done) return
    this.clock = Math.min(this.duration, this.clock + dt)
    while (this.next < this.events.length && this.events[this.next].at <= this.clock)
      synchronous(this.events[this.next++].enter?.())
  }

  /** @brief 跳过余下演出和未触发的提示音。 */
  skip() {
    this.clock = this.duration
  }

  /** @brief 重绘当前帧，不推进时间。 */
  draw(target: T) {
    if (this.done) return
    for (const { at, duration, draw } of this.tracks) {
      const elapsed = this.clock - at
      if (elapsed >= 0 && elapsed < duration) synchronous(draw?.(target, elapsed / duration, elapsed))
    }
  }
}
