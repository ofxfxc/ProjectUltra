/** @file 标准手柄四个面键的方位图。只处理绘制，实际重绑和读屏文本独立。 */
import { stamp, type Ink } from '../paint.ts'
import { label } from '../typography.ts'
import { buttonLabel } from './legend.ts'
import type { FaceLabels } from './settings.ts'

// 不同字体中乘号可能只有空心方框一半大。方位图内四个图形统一成 14 像素。
const glyphs = [
  ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'],
  ['..###..', '.#...#.', '#.....#', '#.....#', '#.....#', '.#...#.', '..###..'],
  ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#######'],
  ['...#...', '..#.#..', '..#.#..', '.#...#.', '.#...#.', '#.....#', '#######'],
]
const offsets = [
  [0, 11],
  [23, 0],
  [-23, 0],
  [0, -11],
] as const

/** @brief 以给定位置为中心，按标准手柄顺序在 66 × 42 内标出四颗面键。 */
export function paintFaceButtons(
  c: Ink,
  x: number,
  y: number,
  faces: FaceLabels,
  color = '#fff6de',
  font?: string,
) {
  c.save()
  try {
    for (const [i, [dx, dy]] of offsets.entries()) {
      const cx = Math.round(x + dx),
        cy = Math.round(y + dy)
      c.fillStyle = '#100d1b'
      c.fillRect(cx - 10, cy - 7, 20, 14)
      c.fillRect(cx - 7, cy - 10, 14, 20)
      if (faces === 'symbols') stamp(c, glyphs[i], cx - 7, cy - 7, 2, color)
      else label(c, buttonLabel(i, faces), cx, cy, 19, 17, color, font, 'center')
    }
  } finally {
    c.restore()
  }
}
