/** @file 鼠标、触屏和键盘共用一张时间表。按钮只保存坐标，实际内容来自剧本。 */
import { stroke } from './stroke.ts'
import { brushes, type Brush } from '../project/draft.ts'
import { el, hint, setText } from './dom.ts'
import { paint } from './history.ts'
import type { Session } from './state.ts'

const compass = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖']
const directions: Record<string, number[]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
}

/** @brief 拖动期间固定笔刷。按下同色格子时整笔改为擦除。 */
export class Matrix {
  private readonly book: Session
  private brush: Brush = 'o'
  private strokes = new Map<Brush, HTMLButtonElement>()
  private readonly cells: HTMLButtonElement[] = []
  private readonly rows: HTMLElement[] = []
  private readonly cols: HTMLElement[] = []
  private active = -1
  private origin?: HTMLButtonElement

  /** @brief 弹体的发射格独立于当前播放拍号。返回供定位按钮显示的拍号和方位。 */
  trace(index?: number) {
    this.origin?.removeAttribute('data-origin')
    this.origin = index === undefined ? undefined : this.cells[index]
    if (!this.origin || index === undefined) return
    this.origin.setAttribute('data-origin', '')
    const row = Math.floor(index / 8)
    const lane = this.book.score.mode === 'guard' ? compass[row] : String(row + 1)
    return (index % 8) + 1 + ' / ' + lane
  }

  /** @brief 聚焦发射格，不直接修改谱面或丢弃暂停中的录像。 */
  focusTrace() {
    this.origin?.scrollIntoView({ block: 'center' })
    this.origin?.focus({ preventScroll: true })
  }

  constructor(s: Session) {
    this.book = s
    for (const brush of brushes) {
      const b = document.createElement('button')
      b.dataset.ink = brush
      b.onclick = () => {
        this.brush = brush
        this.draw()
      }
      this.strokes.set(brush, b)
      el('brushes').append(b)
    }
    const root = el('matrix')
    root.append(document.createElement('span'))
    for (let col = 0; col < 8; col++) {
      const v = document.createElement('span')
      v.textContent = String(col + 1)
      this.cols.push(v)
      root.append(v)
    }
    for (let row = 0; row < 8; row++) {
      const axis = document.createElement('span')
      this.rows.push(axis)
      root.append(axis)
      for (let col = 0; col < 8; col++) {
        const cell = document.createElement('button')
        const index = 8 * row + col
        cell.tabIndex = index === 0 ? 0 : -1
        cell.dataset.cell = String(index)
        cell.onfocus = () => {
          for (const b of this.cells) b.tabIndex = b === cell ? 0 : -1
        }
        cell.onkeydown = (e) => {
          const arrow = directions[e.key]
          if (!arrow) return
          e.preventDefault()
          const [dx, dy] = arrow
          this.cells[8 * ((row + dy + 8) % 8) + ((col + dx + 8) % 8)].focus()
        }
        cell.onclick = (e) => {
          if (e.detail === 0) {
            this.mark(index, this.color(index))
            s.history.split()
          }
        }
        root.append(cell)
        this.cells.push(cell)
      }
    }

    let ink: Brush = 'o',
      last = -1
    const draw = (i: number) => {
      if (i < 0 || i === last) return
      this.mark(i, ink)
      last = i
    }
    stroke(root, {
      begin: (e) => {
        if (!(e.target instanceof HTMLButtonElement)) return false
        s.history.split()
        const i = Number(e.target.dataset.cell)
        ink = this.color(i)
        last = -1
        draw(i)
        return true
      },
      move: (e) => {
        const node = document.elementFromPoint(e.clientX, e.clientY)
        if (!(node instanceof HTMLButtonElement) || !root.contains(node)) return
        const i = Number(node.dataset.cell)
        // 快速横划经过多个格子时，按网格上的直线补齐中间点。
        if (last >= 0) {
          const x = last % 8,
            y = Math.floor(last / 8)
          const dx = (i % 8) - x,
            dy = Math.floor(i / 8) - y
          const n = Math.max(Math.abs(dx), Math.abs(dy))
          for (let j = 1; j < n; j++)
            draw(Math.round(y + (dy * j) / n) * 8 + Math.round(x + (dx * j) / n))
        }
        draw(i)
      },
      end: () => s.history.split(),
    })
  }

  private color(i: number): Brush {
    const old = this.book.score.columns[i % 8][Math.floor(i / 8)]
    return old === this.brush ? '.' : this.brush
  }

  private mark(i: number, ink: Brush) {
    const s = this.book
    s.column = i % 8
    s.edit((d) => paint(d.waves[s.index], i % 8, Math.floor(i / 8), ink), 'stroke')
  }

  /** @brief 编辑时标出选列，演奏时只在跨拍时移动指示线。 */
  beat(col: number) {
    if (col === this.active) return
    if (this.active >= 0) this.highlight(this.active, false)
    this.active = col
    if (col >= 0) this.highlight(col, true)
  }

  private highlight(col: number, value: boolean) {
    this.cols[col]?.classList.toggle('beat', value)
    for (let i = col; i < 64; i += 8) this.cells[i].classList.toggle('beat', value)
  }
  draw() {
    const s = this.book,
      t = s.tr,
      w = s.score,
      guard = w.mode === 'guard'
    for (const [key, node] of this.strokes) {
      node.setAttribute('aria-pressed', String(key === this.brush))
      hint(node, t(key))
    }
    for (let row = 0; row < 8; row++) {
      const name = guard ? compass[row] : String(row + 1)
      setText(this.rows[row], name)
      for (let col = 0; col < 8; col++) {
        const cell = this.cells[row * 8 + col],
          mark = w.columns[col][row] as Brush
        cell.dataset.ink = mark
        hint(cell, col + 1 + ' / ' + name + ' · ' + t(mark))
      }
    }
    setText(el('paint-help'), t(this.brush) + ' · ' + t(guard ? 'shieldPaint' : 'paint'))
    this.beat(s.column)
  }
}
