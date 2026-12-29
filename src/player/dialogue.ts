import {
  typeset,
  spokenBetween,
  glyphOffset,
  paginate,
  type Letter,
  type Dialogue,
} from '../engine/index.ts'
import { text, frame, stamp, type Ink } from './paint.ts'
import { sfx } from './audio.ts'

/** @brief 头像绘制函数。原点在 88×88 区域中心。 */
export type Portrait = (
  c: Ink,
  key: string,
  time: number,
  speaking: boolean,
  expression?: string,
) => void
const cursor = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']

/** @brief 管理分页、逐字声线和快进。只在最后一页播放完毕后向剧情层发送确认。 */
export class DialogueBox {
  private pages: Letter[][] = []
  private page = 0
  private clock = 0
  private shown = 0
  private key = ''
  private hasFace = false
  private mouth = 0

  /** @brief 离开对话或读档时清空播放进度。 */
  reset() {
    this.key = ''
    this.page = 0
    this.shown = 0
    this.clock = 0
    this.mouth = 0
    this.pages = []
  }

  /** @brief 逐字换行，独立测量不同语言的字素宽度。 */
  layout(c: Ink, d: Dialogue, portrait?: Portrait) {
    const key = [d.speaker, d.voice, d.speed, d.portrait, d.text].join('\n')
    if (key === this.key) return
    this.reset()
    this.key = key
    this.hasFace = !!(portrait && d.portrait)
    const width = this.hasFace ? 501 : 608
    c.save()
    c.font = '24px UltraPixel, monospace'
    this.pages = paginate(typeset(d.text, d.speed, d.voice), {
      width,
      rows: 3,
      lineHeight: 30,
      measure: (v) => Math.round(c.measureText(v).width),
    })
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
    this.mouth = fast ? 0 : Math.max(0, this.mouth - dt)
    while (this.shown < letters.length && (fast || letters[this.shown].time <= this.clock)) this.shown++
    if (prev < this.shown && !fast) {
      const g = spokenBetween(letters, prev, this.shown)
      if (g) {
        sfx('talk', g.voice)
        this.mouth = 0.082
      }
    }
    if (more && pressed.has('ok')) return true
    if (this.page + 1 < this.pages.length) {
      if (pressed.has('ok')) {
        this.page++
        this.shown = 0
        this.clock = this.letters[0]?.time ?? 0
        this.mouth = 0
        sfx('move')
      }
      return true
    }
    return false
  }

  /** @brief 只有当前台词最后一页显字完毕后才能提交分支。 */
  get complete() {
    return (
      this.pages.length > 0 && this.shown === this.letters.length && this.page === this.pages.length - 1
    )
  }

  /** @brief 点击命中对话选项时返回可见下标，翻页按钮指向目标页的首项。 */
  pick(x: number, y: number, d: Dialogue) {
    if (!this.complete || y < 148 || y > 195) return
    const start = Math.floor(d.selected / 3) * 3
    const n = Math.min(3, d.choices.length - start)
    if (d.choices.length > 3) {
      if (x >= 45 && x < 82 && start > 0) return start - 3
      if (x >= 684 && x < 724 && start + 3 < d.choices.length) return start + 3
    }
    if (n && x >= 82 && x < 684) return start + Math.floor(((x - 82) * n) / 602)
  }

  /** @brief 绘制姓名、头像、彩色文字与分支。 */
  draw(c: Ink, d: Dialogue, t: number, portrait?: Portrait) {
    frame(c, 40, 21, 688, 178, '#fff', '#040308', 4)
    const speaking = this.shown < this.letters.length
    if (this.hasFace && portrait) {
      c.save()
      c.translate(111, 108)
      portrait(c, d.portrait!, t, this.mouth > 0, this.letters[Math.max(0, this.shown - 1)]?.face)
      c.restore()
    }
    const left = this.hasFace ? 177 : 72
    text(c, d.speaker, left, 46, 20, '#ffd76e', 'left', 700 - left)
    text(c, '*', left, 79, 24, 'white', 'left')
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    c.font = '24px UltraPixel, monospace'
    for (let i = 0; i < this.shown; i++) {
      const g = this.letters[i]
      c.fillStyle = g.color
      const shift = glyphOffset(g, g.index, t)
      c.fillText(g.value, left + 25 + g.x + shift.x, 78 + g.y + shift.y)
    }
    if (speaking) return
    if (!d.choices.length || this.page + 1 < this.pages.length) {
      text(c, '▼', 686, 173 + Math.sin(t * 6) * 2, 14, '#ffea51')
      return
    }
    const start = Math.floor(d.selected / 3) * 3
    const choices = d.choices.slice(start, start + 3)
    if (start > 0) text(c, '◀', 64, 169, 18, '#fff')
    if (start + 3 < d.choices.length) text(c, '▶', 701, 169, 18, '#fff')
    const step = 602 / choices.length
    choices.forEach((o, i) => {
      const x = 86 + i * step
      const active = i + start === d.selected
      if (active) stamp(c, cursor, Math.round(x - 2 + Math.sin(t * 5) * 2), 161, 3, '#ff263e')
      text(c, o.text, x + 24, 169, 24, active ? '#ffea51' : '#fff', 'left', step - 31)
    })
  }
}
