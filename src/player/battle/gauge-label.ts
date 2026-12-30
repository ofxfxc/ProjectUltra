/** @file TP 侧标。数字使用独立的五列点阵，作者也能指定自己的字体。 */
import { stamp, type Ink } from '../paint.ts'
import { label } from '../typography.ts'
import type { TensionPart } from './gauge.ts'

// 每行从左到右读五位，首尾留出折角。与文字字号共享上下边界。
const shapes: Readonly<Record<string, readonly number[]>> = {
  '0': [14, 27, 27, 27, 27, 27, 27, 14],
  '1': [4, 12, 28, 12, 12, 12, 12, 30],
  '2': [14, 27, 3, 6, 12, 24, 24, 31],
  '3': [30, 3, 3, 14, 3, 3, 27, 14],
  '4': [2, 6, 14, 22, 22, 31, 6, 6],
  '5': [31, 24, 24, 30, 3, 3, 27, 14],
  '6': [6, 12, 24, 30, 27, 27, 27, 14],
  '7': [31, 3, 3, 6, 6, 12, 12, 12],
  '8': [14, 27, 27, 14, 27, 27, 27, 14],
  '9': [14, 27, 27, 27, 15, 3, 6, 12],
  '%': [9, 21, 10, 4, 4, 10, 21, 18],
  M: [17, 27, 31, 31, 21, 17, 17, 17],
  A: [14, 27, 27, 27, 31, 27, 27, 27],
  X: [27, 27, 14, 4, 14, 27, 27, 27],
}
const tee = ['#######', '#######', '..###..', '..###..', '..###..', '..###..', '..###..']
const pee = ['######.', '#######', '##...##', '#######', '######.', '##.....', '##.....']

function digits(c: Ink, s: string, x: number, y: number, h: number, color: string) {
  // 只在整数边界上变更笔画粗细。两位数与三位数同样不超出侧标。
  const step = Math.min(Math.round(h * 0.75), Math.floor(33 / s.length))
  const width = step - 2
  const left = x - Math.floor((step * s.length - 2) / 2)
  const top = y - Math.floor(h / 2)
  for (const offset of [2, 0]) {
    c.fillStyle = offset ? '#050207' : color
    for (let i = 0; i < s.length; i++) {
      const bit = shapes[s[i]]
      if (!bit) continue
      for (let r = 0; r < 8; r++) {
        const v = Math.round((r * h) / 8)
        const line = Math.round(((r + 1) * h) / 8) - v
        for (let p = 0; p < 5; p++) {
          if (!(bit[r] & (16 >> p))) continue
          const a = Math.round((p * width) / 5)
          let end = p + 1
          while (end < 5 && bit[r] & (16 >> end)) end++
          c.fillRect(left + i * step + a, top + v + offset, Math.round((end * width) / 5) - a, line)
          p = end - 1
        }
      }
    }
  }
}

/** @brief 自绘标题和读数。达到 100 时可在 MAX 与实际百分数之间选择。 */
export function paintTensionLabel(view: Readonly<TensionPart>) {
  const {
    layout: { label: box, baseline: cy, line, size },
    style,
    c,
    color,
  } = view
  if (!box) return
  const cx = box.x + 16
  const print = (s: string, y: number, ink: string, dx = 0) => {
    for (const offset of [2, 0])
      label(
        c,
        s,
        cx + dx,
        y + offset,
        32 - 2 * Math.abs(dx),
        size,
        offset ? '#050207' : ink,
        style.font,
        'center',
      )
  }
  const pixel = style.digits !== 'printed' && !style.font
  if (style.title !== undefined || !pixel) print(style.title ?? 'TP', cy - Math.round(line * 1.5), color)
  else {
    const y = cy - Math.max(39, Math.round(line * 1.55) + 10)
    for (const offset of [2, 0]) {
      stamp(c, tee, cx - 13, y + offset, 2, offset ? '#050207' : color)
      stamp(c, pee, cx - 2, y + 9 + offset, 2, offset ? '#050207' : color)
    }
  }
  const number = (s: string, y: number, ink: string, dx = 0) => {
    if (!pixel) return print(s, y, ink, dx)
    const height = Math.max(8, Math.min(line - 2, Math.round(size * 0.84)))
    digits(c, s, cx + dx, y, height, ink)
  }
  const n = Math.min(100, Math.max(0, Math.floor(view.amount)))
  if (n === 100 && style.digits !== 'numeric')
    for (let i = 0; i < 3; i++) number('MAX'[i], cy + i * line, color, -4 + i * 4)
  else {
    number(String(n), cy, style.ink ?? '#ffffff')
    number('%', cy + line, style.ink ?? '#ffffff', 1)
  }
}
