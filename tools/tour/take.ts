/** @file 用连续输入的游程编码记录试玩。只在实际画面推进之后确认这段输入。 */
import {
  maxFrames,
  maxSteps,
  maxShots,
  waitLimit,
  readTour,
  tourVersion,
  type Step,
  type Button,
  type Tour,
  type Visible,
} from './plan.ts'
import type { Chord } from './controls.ts'

export interface Segment extends Chord {
  frames: number
  button?: Button
}
export interface Tag {
  shot: string
  chapter?: string
  note?: string
}
export interface Recording {
  title: string
  locale: string
  sha256: string
}

function joins(prior: Step | undefined, part: Segment) {
  if (!prior || prior.shot || prior.expect || prior.until || prior.button || part.button) return false
  const n = part.keys?.length ?? 0
  return (
    n === (prior.keys?.length ?? 0) &&
    n === (part.carry?.length ?? 0) &&
    (!n || prior.keys!.every((k) => part.carry?.includes(k) && part.keys?.includes(k)))
  )
}

/** @brief 编辑内存中的单次试玩。标记绑定已绘制的末帧，章节从该帧开始。 */
export class Take {
  private steps: Step[] = []
  private total = 0
  private marks = 0

  get length() {
    return this.total
  }
  get count() {
    return this.steps.length
  }
  get shots() {
    return this.marks
  }
  get marked() {
    return !!this.steps.at(-1)?.shot
  }
  /** @brief 提交前查预算。在按键持续期间允许延长最后一步。 */
  available(input: Segment) {
    return (
      Number.isSafeInteger(input.frames) &&
      input.frames > 0 &&
      this.total + input.frames <= maxFrames &&
      (this.count < maxSteps || joins(this.steps.at(-1), input))
    )
  }

  /** @brief 调用方传入动作、帧数和该段输入执行后返回的实际帧号。 */
  add(input: Segment, frame: number) {
    if (!this.available(input) || frame !== this.total + input.frames) throw new RangeError('frame')
    const old = this.steps.at(-1)
    if (old && joins(old, input)) old.frames = (old.frames ?? 1) + input.frames
    else {
      const { keys, carry, button, frames } = input
      if (
        (button && (keys?.length || carry?.length)) ||
        carry?.some((k) => !keys?.includes(k) || !old?.keys?.includes(k))
      )
        throw new Error('input')
      this.steps.push({
        ...(frames > 1 ? { frames } : {}),
        ...(keys?.length ? { keys: [...keys] } : {}),
        ...(button ? { button } : {}),
        ...(carry?.length ? { carry: [...carry] } : {}),
      })
    }
    this.total = frame
  }

  /** @brief 只在复演完成后接手。条件等待转换为本次观察到的帧数，原始文件保持不变。 */
  static from(plan: Tour, elapsed: readonly number[]) {
    const take = new Take()
    if (elapsed.length > plan.steps.length) throw new RangeError('steps')
    const entries = elapsed.map((frames, i) => {
      const { until, limit, ...rest } = plan.steps[i]
      if (
        !Number.isSafeInteger(frames) ||
        frames < 1 ||
        frames > (until ? (limit ?? waitLimit) : (rest.frames ?? 1))
      )
        throw new RangeError('frames')
      return { ...rest, frames }
    })
    if (entries.length) take.steps = readTour({ ...plan, steps: entries }).steps
    take.total = elapsed.reduce((a, b) => a + b, 0)
    take.marks = entries.filter((s) => s.shot).length
    return take
  }

  /** @brief 返回从零开始的步骤位置，供缩略图与后续的重命名关联。 */
  mark(tag: Tag, state: Visible) {
    const prev = this.steps.at(-1)
    if (!prev || prev.shot || this.marks >= maxShots) throw new RangeError('shot')
    const split = !!(tag.chapter && (prev.frames ?? 1) > 1)
    if (split && this.count >= maxSteps) throw new RangeError('step')
    const checked = checkLabel(tag, state)
    if (split) {
      const { keys } = prev
      const next: Step = keys?.length ? { keys: [...keys], carry: [...keys] } : {}
      prev.frames = prev.frames! - 1
      if (prev.frames === 1) delete prev.frames
      delete prev.expect
      this.steps.push(next)
    }
    Object.assign(this.steps.at(-1)!, checked)
    this.marks++
    return this.count - 1
  }
  /** @brief 改标题和说明时不改变按键、断言与章节。空标签仅删除该帧的截图。 */
  rename(index: number, label?: Pick<Tag, 'shot' | 'note'>) {
    const current = this.steps[index]
    if (!current?.shot) throw new RangeError('shot')
    if (label) {
      const { shot, note } = checkLabel(label)
      current.shot = shot
      if (note) current.note = note
      else delete current.note
    } else {
      delete current.shot
      delete current.note
      this.marks--
    }
  }
  /** @brief 导出独立的校验副本。末步也保留状态，方便没有截图的路线回归。 */
  plan(meta: Recording, state: Visible) {
    const clean = readTour({ format: tourVersion, ...meta, steps: this.steps })
    clean.steps.at(-1)!.expect = { ...state }
    return readTour(clean)
  }
}

/** @brief 写入前与命令行使用同一个校验器。 */
function checkLabel(label: Tag, state?: Visible) {
  const { shot, note, chapter } = label
  return readTour({
    format: tourVersion,
    title: 'Take',
    locale: 'en',
    steps: [{ shot, note, chapter, expect: state }],
  }).steps[0]
}
