import { typeset, type Glyph, type Dialogue } from '../engine/index.ts'
import { text, frame, stamp, type Ink } from './paint.ts'
import { sfx } from './audio.ts'

/** @brief 头像绘制函数。原点在 88×88 区域中心。 */
export type Portrait = (c: Ink, key: string, time: number, speaking: boolean) => void
type Letter = Glyph & { x: number; y: number }
const arrow = ['#...', '###.', '####', '###.', '#...']

/** @brief 管理分页、逐字声线和快进。只在最后一页播放完毕后向剧情层发送确认。 */
export class DialogueBox {
  private pages: Letter[][] = []
  private page = 0
  private clock = 0
  private shown = 0
  private key = ''
  private hasFace = false

  /** @brief 离开对话或读档时清空播放进度。 */
  reset() {
    this.key = ''
    this.page = 0
    this.shown = 0
    this.clock = 0
    this.pages = []
  }

  /** @brief 逐字换行，独立测量不同语言的字素宽度。 */
  layout(c: Ink, d: Dialogue, portrait?: Portrait) {
    const key = d.speaker + '\n' + d.text
    if (key === this.key) return
    this.reset()
    this.key = key
    this.hasFace = !!(portrait && d.portrait)
    const width = this.hasFace ? 501 : 608
    this.pages = [[]]
    c.save()
    c.font = '24px UltraPixel, monospace'
    let x = 0,
      y = 0
    for (const g of typeset(d.text, d.speed, d.voice)) {
      const w = Math.round(c.measureText(g.value).width)
      if (x + w > width || g.value === '\n') {
        x = 0
        y += 32
      }
      if (y >= 96) {
        this.pages.push([])
        y = 0
      }
      if (g.value === '\n') continue
      this.pages[this.pages.length - 1].push({ ...g, x, y })
      x += w
    }
    c.restore()
  }

  private get letters() {
    return this.pages[this.page] ?? []
  }

  /** @brief 返回 true 表示按键用于翻页或快进。 */
  advance(dt: number, pressed: ReadonlySet<string>, held: ReadonlySet<string>) {
    const letters = this.letters
    const fast = pressed.has('ok') || held.has('back') || pressed.has('back')
    const more = this.shown < letters.length
    this.clock += dt
    const prev = this.shown
    while (this.shown < letters.length && (fast || letters[this.shown].time <= this.clock)) this.shown++
    if (prev < this.shown && !fast) {
      const g = letters[this.shown - 1]
      if (!/[\s。！？，、,.!?]/.test(g.value)) sfx('talk', g.voice)
    }
    if (more && pressed.has('ok')) return true
    if (this.page + 1 < this.pages.length) {
      if (pressed.has('ok')) {
        this.page++
        this.shown = 0
        this.clock = this.letters[0]?.time ?? 0
        sfx('move')
      }
      return true
    }
    return false
  }

  /** @brief 点击命中对话选项时返回原始下标。 */
  pick(x: number, y: number, d: Dialogue) {
    if (this.shown < this.letters.length || this.page + 1 < this.pages.length || y < 148 || y > 195)
      return
    const start = Math.floor(d.selected / 3) * 3
    const n = Math.min(3, d.choices.length - start)
    if (n && x >= 82 && x < 684) return start + Math.floor(((x - 82) * n) / 602)
  }

  /** @brief 绘制姓名、头像、彩色文字与分支。 */
  draw(c: Ink, d: Dialogue, t: number, portrait?: Portrait) {
    frame(c, 40, 21, 688, 178, '#fff', '#040308', 4)
    const speaking = this.shown < this.letters.length
    if (this.hasFace && portrait) {
      c.save()
      c.translate(111, 108)
      portrait(c, d.portrait!, t, speaking)
      c.restore()
    }
    const left = this.hasFace ? 177 : 72
    text(c, d.speaker, left, 46, 20, '#ffd76e', 'left')
    text(c, '*', left, 79, 24, 'white', 'left')
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    c.font = '24px UltraPixel, monospace'
    for (let i = 0; i < this.shown; i++) {
      const g = this.letters[i]
      c.fillStyle = g.color
      c.fillText(g.value, left + 25 + g.x, 78 + g.y)
    }
    if (speaking) return
    if (!d.choices.length || this.page + 1 < this.pages.length) {
      text(c, '▼', 686, 173 + Math.sin(t * 6) * 2, 14, '#ffea51')
      return
    }
    const start = Math.floor(d.selected / 3) * 3
    const choices = d.choices.slice(start, start + 3)
    const step = 602 / choices.length
    choices.forEach((o, i) => {
      const x = 86 + i * step
      const active = i + start === d.selected
      if (active) stamp(c, arrow, x, 162, 3, '#ff415e')
      text(c, o.text, x + 24, 169, 24, active ? '#ffea51' : '#fff', 'left', step - 31)
    })
  }
}
