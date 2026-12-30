/** @file 红邮筒升旗和回信。编辑者可把四个状态重新分给任何道具。 */
import { strip } from './frames.ts'
import {
  type Pixel,
  tile,
  ink,
  night,
  plum,
  blue,
  shade,
  white,
  paper,
  shadow,
  brick,
  red,
  pink,
  gold,
  lemon,
  sienna,
  brass,
} from '../iris/ink.ts'

function post(p: Pixel, n: number) {
  const raise = [0, 1, 3, 4, 4, 4, 4, 4][n]
  const x = 24
  p.oval(x, 44, 13, 2, ink)
  p.rect(x - 4, 29, 9, 16, ink)
  p.rect(x - 2, 31, 5, 13, plum)
  p.rect(x - 2, 33, 2, 11, brass)
  p.rect(x - 9, 42, 19, 3, ink)
  p.rect(x - 8, 42, 17, 2, night)
  p.rect(x - 6, 42, 14, 1, shadow)
  p.rect(x - 5, 36, 11, 3, ink)
  p.rect(x - 5, 36, 11, 1, gold)
  p.oval(x, 20, 11, 7, ink)
  p.rect(x - 11, 20, 23, 15, ink)
  p.oval(x, 20, 10, 6, brick)
  p.rect(x - 10, 20, 21, 12, brick)
  p.rect(x + 7, 20, 4, 12, sienna)
  p.line(x + 7, 16, x + 10, 20, sienna)
  p.rect(x - 10, 21, 3, 10, red)
  p.rect(x - 9, 21, 1, 9, pink)
  p.line(x - 7, 17, x - 3, 15, pink)
  p.line(x - 7, 18, x - 3, 16, red)
  p.rect(x - 2, 15, 5, 1, pink)
  p.rect(x - 12, 19, 25, 2, ink)
  p.rect(x - 11, 19, 23, 1, pink)
  p.rect(x - 7, 22, 15, 4, sienna)
  p.rect(x - 6, 22, 13, 3, ink)
  p.rect(x - 5, 25, 11, 1, pink)
  p.rect(x - 4, 27, 9, 4, paper)
  p.line(x - 4, 27, x, 29, blue)
  p.line(x + 4, 27, x, 29, blue)
  p.rect(x - 13, 32, 27, 3, ink)
  p.rect(x - 12, 32, 25, 1, brass)
  p.rect(x - 10, 32, 16, 1, gold)
  const tip = 35 + Math.round(5 * Math.cos((raise * Math.PI) / 8))
  const y = 26 - raise * 4
  for (let i = -1; i <= 1; i++) p.line(35 + i, 26, tip + i, y, i === 0 ? lemon : ink)
  p.oval(35, 26, 2, 2, ink)
  p.oval(35, 26, 1, 1, gold)
  if (n) {
    tile(
      p,
      red,
      ink,
      [tip - 1, y - 2],
      [tip + 7, y - 2],
      [tip + 5, y + 1],
      [tip + 7, y + 4],
      [tip - 1, y + 4],
    )
    p.rect(tip, y - 1, 6, 1, pink)
  }
  if (n >= 2) {
    const dy = [0, 0, 0, 4, 6, 7, 6, 5][n]
    const top = 21 - dy
    p.rect(x - 6, top, 13, 3 + dy, ink)
    p.rect(x - 5, top + 1, 11, 1 + dy, white)
    if (n > 2) {
      p.line(x - 5, top + 1, x, top + 4, shadow)
      p.line(x + 5, top + 1, x, top + 4, shadow)
      p.rect(x - 1, top + 4, 3, 2, brick)
    }
    if (n >= 4) p.star(x - 8, 11 - (n % 3), [1, 2, 3, 1][n - 4], lemon)
  }
  p.rect(x - 4, 40, 9, 1, shade)
}

/** @brief 无动画时使用 idle。打开、关闭和两端稳定态可以各自独立播放。 */
export function box() {
  return strip(
    { w: 48, h: 48, count: 8, paint: post },
    {
      idle: [[0], 1],
      off: [[0], 1],
      turnOn: [[0, 1, 2, 3], 10, false],
      on: [[4, 5, 6, 7], 5],
      turnOff: [[3, 2, 1, 0], 10, false],
    },
  )
}
