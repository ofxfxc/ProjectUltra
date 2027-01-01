/** @file 录制与重演共用的时钟。只有玩家响应后才更新路线，静止画面不会计入时长。 */
import { Controls } from '../controls.ts'
import {
  difference,
  duration,
  maxFrames,
  type Button,
  type Tour,
  type Step,
  type Visible,
} from '../plan.ts'
import { Take, type Tag, type Segment } from '../take.ts'
import type { Frame } from './protocol.ts'
import type { Booth, GameFile } from './booth.ts'

export interface Photo extends Tag, Frame {
  /** @brief 录制中的步骤下标，从零开始。 */
  index: number
  png: string
}
interface View {
  update: () => void
  fault: (reason: unknown) => void
}
const describe = (expected: Step['expect'], observed: Visible) =>
  difference(expected, observed)
    .map(
      ({ field, expected, actual }) =>
        field + ' ' + JSON.stringify(expected) + ' ≠ ' + JSON.stringify(actual),
    )
    .join(' / ')

/** @brief 一个窗口对应一次演出。按整步复现或在两次绘制之间切换到实时输入。 */
export class Session {
  private readonly booth: Booth
  private readonly view: View
  readonly file: GameFile
  readonly input = new Controls()
  readonly shots: Photo[] = []
  readonly locale: string
  readonly changes: Frame[]
  current: Frame
  tape = new Take()
  live = false
  private request = 0
  private ticker?: Promise<void>
  private time = 0
  private lag = 0
  allowed: Button[] = []
  private frozen?: { frame: number; png: string }
  private store?: Button
  private closed = false
  private locked = false

  constructor(booth: Booth, file: GameFile, initial: Frame, view: View) {
    this.booth = booth
    this.file = file
    this.current = initial
    this.changes = [initial]
    this.locale = initial.state.language
    this.view = view
  }

  plan(title: string) {
    return this.tape.plan({ title, locale: this.locale, sha256: this.file.sha256 }, this.current.state)
  }

  /** @brief 键盘、屏幕按钮均在下一逻辑帧生效。 */
  button(action: Button) {
    if (!this.allowed.includes(action) || this.store || this.closed || !this.live) return false
    this.input.clear()
    this.store = action
    return true
  }
  private async advance(segment: Segment, until?: Step['until']) {
    const reply = await this.booth.ask({ op: 'step', segment, until })
    const n = reply.result.frame - this.current.frame
    if (!Number.isInteger(n) || n < 1 || n > segment.frames || (!reply.matched && n !== segment.frames))
      throw Error('frame')
    this.allowed = reply.allowed
    this.current = reply.result
    this.changes.push(...reply.changes)
    return reply.matched
  }

  /** @brief 暂停图只在时钟前进后失效。页面转向、改变窗口宽度或切换标签时仍可看到这一帧。 */
  get still() {
    return this.frozen?.frame === this.current.frame ? this.frozen.png : undefined
  }
  async picture() {
    if (this.still) return this.still
    const { png } = await this.booth.ask({ op: 'picture' })
    if (typeof png !== 'string' || png.length > 5592408 || !png.startsWith('iVBORw0KGgo'))
      throw Error('image')
    this.frozen = { frame: this.current.frame, png: 'data:image/png;base64,' + png }
    return this.frozen.png
  }
  /** @brief 在已经停稳的画面上存图。重命名和删除不需要再次运行玩家。 */
  async mark(tag: Tag) {
    const png = await this.picture()
    const index = this.tape.mark(tag, this.current.state)
    const shot = { ...this.current, ...tag, index, png }
    this.shots.push(shot)
    return shot
  }
  rename(photo: Photo, label?: Pick<Tag, 'shot' | 'note'>) {
    const i = this.shots.indexOf(photo)
    if (i < 0) throw Error('shot')
    this.tape.rename(photo.index, label)
    if (label) Object.assign(photo, { shot: label.shot, note: label.note })
    else this.shots.splice(i, 1)
  }
  private async tick(n: number) {
    const button = this.store && this.allowed.includes(this.store) ? this.store : undefined
    this.store = undefined
    const part: Segment = button
      ? { button, frames: 1 }
      : { ...this.input.sample(), frames: Math.min(n, maxFrames - this.tape.length) }
    if (!this.tape.available(part)) {
      this.live = false
      this.input.clear()
      await this.booth.ask({ op: 'audio', pause: true })
      this.view.fault(Error('limit'))
      return
    }
    await this.advance(part)
    this.tape.add(part, this.current.frame)
    this.view.update()
  }
  private draw = (time: number) => {
    if (!this.live) return
    // 最多补四帧。慢设备延长预览时间，不跳过碰撞或把几秒输入挤到同一批。
    this.lag += this.time ? Math.max(0, Math.min(time - this.time, 1000 / 15)) * 60 : 1000
    this.time = time
    const n = Math.min(4, Math.floor(this.lag / 1000))
    if (n && !this.ticker) {
      this.lag -= 1000 * n
      this.ticker = this.tick(n)
        .catch((e) => {
          this.live = false
          this.locked = true
          this.input.clear()
          this.view.fault(e)
        })
        .finally(() => {
          this.ticker = undefined
        })
    } else if (this.ticker) this.lag = Math.min(4000, this.lag)
    this.request = requestAnimationFrame(this.draw)
  }
  get stopped() {
    return this.closed || this.locked
  }
  async resume() {
    if (this.stopped) throw Error('closed')
    if (this.live) return
    await this.booth.ask({ op: 'audio', pause: false })
    this.time = this.lag = 0
    this.live = true
    this.request = requestAnimationFrame(this.draw)
  }
  async pause() {
    this.live = false
    cancelAnimationFrame(this.request)
    this.input.clear()
    this.store = undefined
    await this.ticker
    if (!this.stopped) {
      await this.booth.ask({ op: 'audio', pause: true })
      await this.picture()
    }
  }
  /** @brief 暂停时精确前进一步，不补帧。 */
  async single() {
    if (this.live || this.stopped) throw Error('busy')
    await this.tick(1)
    this.input.clear()
    await this.booth.ask({ op: 'audio', pause: true })
    await this.picture()
  }
  /** @brief 在干净播放器重演至第 stop 步。保存实际用时，成功后可从这里继续录。 */
  async replay(plan: Tour, stop: number, onStep: (n: number) => void, signal: AbortSignal) {
    if (this.current.frame || stop < 1 || stop > plan.steps.length) throw Error('steps')
    if ((plan.sha256 && plan.sha256 !== this.file.sha256) || plan.locale !== this.locale)
      throw Error('mismatch')
    const actual: number[] = []
    await this.booth.ask({ op: 'audio', pause: true })
    for (let i = 0; i < stop; i++) {
      const s = plan.steps[i],
        start = this.current.frame
      let left = duration(s)
      while (left) {
        if (signal.aborted) throw Error('cancelled')
        const frames = Math.min(30, left)
        const match = await this.advance(
          {
            keys: s.keys,
            frames,
            button: left === duration(s) ? s.button : undefined,
            carry: left === duration(s) ? s.carry : s.keys,
          },
          s.until,
        )
        left -= frames
        if (match) break
      }
      const { frame, state } = this.current
      const problem = describe(s.until, state) || describe(s.expect, state)
      if (problem) throw Error('#' + (i + 1) + ' · ' + frame + 'f · ' + problem)
      if (s.shot)
        this.shots.push({
          ...this.current,
          index: i,
          chapter: s.chapter,
          shot: s.shot,
          note: s.note,
          png: await this.picture(),
        })
      actual.push(frame - start)
      onStep(i + 1)
    }
    this.tape = Take.from(plan, actual)
    await this.booth.ask({ op: 'audio', pause: true })
  }
  dispose() {
    this.closed = true
    this.live = false
    cancelAnimationFrame(this.request)
    this.input.clear()
    this.booth.close()
  }
}
