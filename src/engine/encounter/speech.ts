import type { Combat } from '../combat.ts'
import { typeset, type Glyph } from '../typewriter.ts'
import type { AttackIntent, Speech, FeedbackSink } from './model.ts'

/** @brief 敌人当前说话的内容。仅包含已经揭示的字素。 */
export interface SpeechFrame {
  source: number
  speaker: string
  text: string
  full: string
  done: boolean
}

/** @brief 敌方轮流发言，语速与地图打字机共用。快进和翻译不会重新触发策略。 */
export class SpeechTrack {
  private readonly lines: (Speech & { source: number })[]
  private readonly battle: Combat
  private glyphs: Glyph[] = []
  private clock = 0
  private shown = 0
  private generation = -1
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
    this.glyphs = typeset(tr.resolve(line.text), line.speed, line.voice)
    this.shown = this.clock = 0
    this.generation = tr.version
  }
  get frame(): SpeechFrame | undefined {
    this.load()
    const line = this.lines[0]
    if (!line) return
    const source = line.source
    return {
      source,
      speaker: this.battle.i18n.resolve(line.speaker ?? this.battle.enemies[source].name),
      text: this.glyphs
        .slice(0, this.shown)
        .map((g) => g.value)
        .join(''),
      full: this.glyphs.map((g) => g.value).join(''),
      done: this.shown === this.glyphs.length,
    }
  }
  advance(dt: number, pressed: ReadonlySet<string>, held: ReadonlySet<string>, notify: FeedbackSink) {
    this.load()
    if (!this.active) return
    const skip = pressed.has('ok')
    const fast = held.has('back') || pressed.has('back')
    const before = this.shown
    const end = this.glyphs.at(-1)?.time ?? 0
    const hold = this.lines[0].hold ?? 1.3
    this.clock += dt
    if (before === this.glyphs.length && (skip || this.clock >= end + hold)) {
      this.lines.shift()
      this.generation = -1
      return
    }
    if (skip || fast) {
      this.shown = this.glyphs.length
      this.clock = Math.max(this.clock, end)
      return
    }
    while (this.shown < this.glyphs.length && this.glyphs[this.shown].time <= this.clock) this.shown++
    if (this.shown > before) {
      const last = this.glyphs[this.shown - 1]
      if (/[\p{L}\p{N}]/u.test(last.value)) notify('talk', last.voice)
    }
  }
}
