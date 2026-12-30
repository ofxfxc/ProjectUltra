import type { Combat } from '../combat.ts'
import { typeset, spokenBetween, type Glyph } from '../typewriter.ts'
import type { AttackIntent, Speech, FeedbackSink } from './model.ts'

/** @brief 敌人当前说话的内容。仅包含已经揭示的字素。 */
export interface SpeechFrame {
  source: number
  speaker: string
  text: string
  full: string
  /** @brief 当前页已显示完毕。page 从零开始，pages 为页数。 */
  done: boolean
  page: number
  pages: number
  bubble?: string
  glyphs: readonly Glyph[]
  shown: number
  clock: number
  talking: boolean
  face?: string
}

/** @brief 敌方轮流发言，语速与地图打字机共用。快进和翻译不会重新触发策略。 */
export class SpeechTrack {
  private readonly lines: (Speech & { source: number })[]
  private readonly battle: Combat
  private glyphs: Glyph[] = []
  private mouth = 0
  private clock = 0
  private shown = 0
  private generation = -1
  private raw = ''
  private full = ''
  private offsets: number[] = []
  private ends: readonly number[] = []
  private page = 0
  private finishedAt?: number
  constructor(b: Combat, intents: readonly AttackIntent[]) {
    this.battle = b
    this.lines = intents.flatMap((i) => (i.lines ?? []).map((line) => ({ ...line, source: i.source })))
  }
  get active() {
    return this.lines.length > 0
  }
  private load() {
    const line = this.lines[0]
    const tr = this.battle.i18n
    if (!line || this.generation === tr.version) return
    const source = tr.resolve(line.text)
    if (this.generation >= 0 && source === this.raw) {
      this.generation = tr.version
      return
    }
    this.raw = source
    this.glyphs = typeset(source, line.speed, line.voice)
    this.full = this.glyphs.map((g) => g.value).join('')
    this.offsets = [0]
    let end = 0
    for (const glyph of this.glyphs) this.offsets.push((end += glyph.value.length))
    this.shown = this.clock = this.mouth = 0
    this.generation = tr.version
    this.page = 0
    this.ends = [this.glyphs.length]
    this.finishedAt = undefined
  }
  /** @brief 输入每一页末尾的源字素下标（不含）。无界面宿主默认整句一页。 */
  setPages(ends: readonly number[]) {
    this.load()
    if (
      !this.active ||
      ends === this.ends ||
      (ends.length === this.ends.length && ends.every((n, i) => n === this.ends[i]))
    )
      return
    if (
      ends.at(-1) !== this.glyphs.length ||
      ends.some(
        (n, i) => !Number.isSafeInteger(n) || n < 0 || (i ? n <= ends[i - 1] : !n && ends.length > 1),
      )
    )
      throw new RangeError('气泡页界必须严格递增并覆盖整句')
    const justTurned = this.page > 0 && this.shown === this.ends[this.page - 1]
    this.ends = [...ends]
    this.page = ends.findIndex((n) => n > this.shown || (!justTurned && n === this.shown))
    if (this.page < 0) this.page = ends.length - 1
    this.finishedAt = undefined
  }

  get frame(): SpeechFrame | undefined {
    this.load()
    const line = this.lines[0]
    if (!line) return
    const source = line.source
    return {
      source,
      speaker: this.battle.i18n.resolve(line.speaker ?? this.battle.enemies[source].name),
      text: this.full.slice(0, this.offsets[this.shown]),
      full: this.full,
      done: this.shown === this.ends[this.page],
      page: this.page,
      pages: this.ends.length,
      bubble: line.bubble,
      glyphs: this.glyphs,
      shown: this.shown,
      clock: this.clock,
      talking: this.mouth > 0,
      face: this.glyphs[Math.max(0, this.shown - 1)]?.face,
    }
  }
  advance(dt: number, pressed: ReadonlySet<string>, held: ReadonlySet<string>, notify: FeedbackSink) {
    this.load()
    if (!this.active) return
    const skip = pressed.has('ok')
    const fast = held.has('back') || pressed.has('back')
    const before = this.shown
    const stop = this.ends[this.page]
    const end = this.glyphs[stop - 1]?.time ?? 0
    const hold = this.lines[0].hold ?? 1.3
    this.clock += dt
    this.mouth = Math.max(0, this.mouth - dt)
    if (before === stop) {
      this.finishedAt ??= this.clock - dt
      if (skip || this.clock >= this.finishedAt + hold) {
        this.mouth = 0
        if (this.page + 1 < this.ends.length) {
          this.page++
          this.clock = end
          this.finishedAt = undefined
        } else {
          this.lines.shift()
          this.generation = -1
        }
      }
      return
    }
    if (skip || fast) {
      this.mouth = 0
      this.shown = stop
      this.clock = Math.max(this.clock, end)
      return
    }
    while (this.shown < stop && this.glyphs[this.shown].time <= this.clock) this.shown++
    if (this.shown > before) {
      const g = spokenBetween(this.glyphs, before, this.shown)
      if (g) {
        notify('talk', g.voice)
        this.mouth = 0.082
      }
    }
  }
}
