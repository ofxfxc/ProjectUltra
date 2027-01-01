/** @file 商店对白与地图对白共用字素、自动断行、语音节拍和表情标记。 */
import { paginate, spokenBetween, typeset, type Letter, type Rect } from '../../engine/index.ts'
import { fontFace, limit } from '../typography.ts'
import type { StorefrontOptions } from './model.ts'

export function bodySize(options: StorefrontOptions) {
  return Math.round(limit(options.size, 21, 14, 34))
}

function metrics(o: StorefrontOptions) {
  const font = fontFace(bodySize(o), o.font)
  if (o.measure) return (s: string) => o.measure!(s, font)
  const c = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
  if (c) c.font = font
  return (s: string) => (c ? Math.ceil(c.measureText(s).width) : bodySize(o))
}

/** @internal 渲染只读取状态。逐字音效在步进时发出，不受重绘次数影响。 */
export class StoreSpeech {
  private measure: (value: string) => number
  private options: StorefrontOptions
  private pages: Letter[][] = [[]]
  private instant = false
  private time = 0
  private mouth = 0
  part = 0
  shown = 0
  constructor(options: StorefrontOptions) {
    this.options = options
    this.measure = metrics(options)
  }
  get parts() {
    return this.pages.length
  }
  get letters() {
    return this.pages[this.part]
  }
  get complete() {
    return this.shown === this.letters.length
  }
  get speaking() {
    return this.mouth > 0
  }
  get face() {
    return this.letters[Math.max(0, this.shown - 1)]?.face
  }
  set(text: string, box: Rect, speed?: number, voice?: number) {
    const lh = bodySize(this.options) + 7
    this.pages = paginate(typeset(text, speed, voice), {
      width: box.w,
      rows: Math.max(1, Math.floor(box.h / lh)),
      lineHeight: lh,
      measure: this.measure,
      balance: true,
      keepParagraphs: this.options.keepParagraphs ?? true,
    })
    this.part = 0
    this.time = this.mouth = 0
    this.instant = speed === undefined
    this.shown = this.instant ? this.letters.length : 0
  }
  advance() {
    if (this.complete) {
      if (this.part + 1 >= this.parts) return false
      this.part++
      this.time = this.letters[0]?.time ?? 0
      this.shown = this.instant ? this.letters.length : 0
    } else this.shown = this.letters.length
    this.mouth = 0
    return true
  }
  tick(dt: number) {
    this.mouth = Math.max(0, this.mouth - dt)
    this.time += dt
    const before = this.shown,
      letters = this.letters
    while (this.shown < letters.length && letters[this.shown].time <= this.time) this.shown++
    const spoken = spokenBetween(letters, before, this.shown)
    if (spoken) {
      this.mouth = 0.08
      return spoken.voice
    }
  }
}
