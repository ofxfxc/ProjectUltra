import { visualEffects, stationary } from './visuals.ts'
import {
  typeset,
  spokenBetween,
  glyphOffset,
  paginate,
  type Letter,
  type Dialogue,
  type Game,
  type Diagnostics,
} from '../engine/index.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import { layers } from './layers.ts'
import { styles } from './styles.ts'
import { fontFace, label } from './typography.ts'
import {
  layoutDialogue,
  type DialogueLayout,
  type DialogueStyle,
  type DialogueTheme,
} from './dialogue-layout.ts'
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
  private style: DialogueStyle = {}
  private plan?: DialogueLayout
  private host?: Game
  private diagnostics?: Diagnostics
  private metrics = ''
  private mouth = 0

  /** @brief 离开对话或读档时清空播放进度。 */
  reset() {
    this.key = ''
    this.host = undefined
    this.diagnostics = undefined
    this.plan = undefined
    this.metrics = ''
    this.page = 0
    this.shown = 0
    this.clock = 0
    this.mouth = 0
    this.pages = []
  }

  /** @brief 清除字宽缓存。异步字体加载后由宿主调用。 */
  invalidate() {
    this.metrics = ''
  }

  /** @brief 逐字换行。选项翻页不重置正文，字体变化时保留已经读到的位置。 */
  layout(c: Ink, d: Dialogue, portrait?: Portrait, theme?: DialogueTheme, game?: Game) {
    const key = [d.speaker, d.voice, d.speed, d.portrait, d.text].join('\n')
    if (key !== this.key) this.reset()
    this.host = game
    this.diagnostics = game?.diagnostics
    let base: DialogueStyle = {}
    try {
      const result = typeof theme === 'function' ? theme(d, game) : theme
      synchronous(result)
      base = result ?? {}
    } catch (error) {
      if (!this.diagnostics) throw error
      this.diagnostics.fault('dialogue', 'style', error, d.portrait ?? d.speaker)
    }
    const style = game ? styles.dialogue.resolve(game.events, { ...base }, { game, line: d }) : base
    this.style = style
    const plan = (this.plan = layoutDialogue(d, !!(portrait && d.portrait), style))
    const metrics = [
      style.font,
      style.balance !== false,
      plan.size,
      plan.lineHeight,
      plan.rows,
      plan.body.w,
    ].join('|')
    if (this.metrics === metrics) return
    const seen = this.letters[this.shown - 1]?.index ?? (this.letters[0]?.index ?? 0) - 1
    const finished = this.complete
    this.key = key
    this.metrics = metrics
    c.save()
    c.font = fontFace(plan.size, style.font)
    this.pages = paginate(typeset(d.text, d.speed, d.voice), {
      width: plan.body.w,
      balance: style.balance !== false,
      rows: plan.rows,
      lineHeight: plan.lineHeight,
      measure: (v) => Math.round(c.measureText(v).width),
    })
    c.restore()
    this.page = finished
      ? this.pages.length - 1
      : Math.max(
          0,
          this.pages.reduce((last, p, i) => ((p[0]?.index ?? Infinity) <= seen ? i : last), 0),
        )
    this.shown = finished ? this.letters.length : this.letters.filter((g) => g.index <= seen).length
  }

  /** @brief 当前布局，适用于无障碍层或独立指针输入。 */
  get geometry() {
    return this.plan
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

  /** @brief 返回命中的控件。隐藏的选项、头像和留白都不可点击。 */
  pickTarget(x: number, y: number) {
    if (!this.complete) return
    return this.plan?.buttons.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
  }

  /** @brief 兼容只需要目标下标的宿主。 */
  pick(x: number, y: number, _d: Dialogue) {
    return this.pickTarget(x, y)?.index
  }

  /** @brief 绘制姓名、头像、彩色文字与分支。主题可以包裹或完全替换绘制。 */
  draw(c: Ink, d: Dialogue, t: number, portrait?: Portrait) {
    const layout = this.plan
    if (!layout) return
    const drawDefault = () => this.paint(c, d, t, layout, portrait)
    const custom = this.style.draw
    if (!custom) return drawDefault()
    c.save()
    let failed = false
    try {
      synchronous(
        custom(c, {
          line: d,
          time: t,
          layout,
          letters: this.letters,
          shown: this.shown,
          page: this.page,
          pages: this.pages.length,
          complete: this.complete,
          drawDefault,
        }),
      )
    } catch (error) {
      if (!this.diagnostics) throw error
      this.diagnostics.fault('dialogue', 'draw', error, d.portrait ?? d.speaker)
      failed = true
    } finally {
      c.restore()
    }
    if (failed) drawDefault()
  }

  private paint(c: Ink, d: Dialogue, t: number, plan: DialogueLayout, portrait?: Portrait) {
    const { bounds: r, face, left, right, body, size } = plan
    const style = this.style
    frame(c, r.x, r.y, r.w, r.h, style.border ?? '#fff', style.background ?? '#040308', 4)
    if (face && portrait) {
      c.save()
      try {
        if (plan.portraitClip && c.clip) {
          const clip = plan.portraitClip
          c.beginPath()
          c.rect(clip.x, clip.y, clip.w, clip.h)
          c.clip()
        }
        c.translate(face.x + face.w / 2, face.y + face.h / 2)
        if (face.w !== 88) c.scale(face.w / 88, face.h / 88)
        const game = this.host,
          speaking = this.mouth > 0,
          key = d.portrait!
        const expression = this.letters[Math.max(0, this.shown - 1)]?.face
        const original = () => {
          synchronous(portrait(c, key, t, speaking, expression))
        }
        if (game)
          layers.sprite.draw(
            game.events,
            { c, game, time: t, x: 0, y: 0, place: 'portrait', key, line: d, speaking, expression },
            original,
          )
        else original()
      } catch (error) {
        if (!this.diagnostics) throw error
        this.diagnostics.fault('dialogue', 'portrait', error, d.portrait ?? d.speaker)
      } finally {
        c.restore()
      }
    }
    if (plan.nameSize)
      label(
        c,
        d.speaker,
        left,
        plan.nameY,
        right - left,
        plan.nameSize,
        style.speakerColor ?? '#ffd76e',
        style.font,
      )
    label(c, '*', left, body.y + 1, size, size, '#fff', style.font)
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    c.font = fontFace(size, style.font)
    const still = visualEffects(this.host?.events, 'text').reduceMotion
    for (let i = 0; i < this.shown; i++) {
      const g = this.letters[i]
      c.fillStyle = g.color
      const shift = still ? stationary : glyphOffset(g, g.index, t)
      c.fillText(g.value, body.x + g.x + shift.x, body.y + g.y + shift.y)
    }
    if (this.shown < this.letters.length) return
    const selected = style.selectedColor ?? '#ffea51'
    if (!d.choices.length || !this.complete) {
      text(c, '▼', right - 14, r.y + r.h - 26 + (still ? 0 : Math.sin(t * 6) * 2), 14, selected)
      return
    }
    for (const item of plan.buttons) {
      const { x, y, w, h, index, action } = item
      const mid = y + Math.floor(h / 2)
      if (action !== 'choice') {
        text(c, action === 'previous' ? '◀' : '▶', x + w / 2, mid, 16)
        continue
      }
      const active = index === d.selected
      const scale = plan.choiceSize >= 18 ? 2 : 1
      const inset = 12 + scale * 7
      if (active)
        stamp(c, cursor, Math.round(x + 3 + Math.sin(t * 5) * 1.5), mid - 3 * scale, scale, '#ff263e')
      label(
        c,
        d.choices[index].text,
        x + inset,
        mid,
        w - inset - 6,
        plan.choiceSize,
        active ? selected : '#fff',
        style.font,
      )
    }
  }
}
