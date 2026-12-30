/** @file 索影。感应线圈、磁带轮、老式听筒，头部转向与各根线缆独立采样。 */
import { type Pixel, facet } from '../../kit/art/pixel.ts'
import {
  type Movement,
  blue,
  cable,
  cream,
  cyan,
  gold,
  ink,
  magenta,
  metal,
  mint,
  navy,
  purple,
  red,
  shell,
  white,
} from './pose.ts'

function spool(p: Pixel, m: Movement) {
  const x = 11,
    y = -6
  p.oval(x, y, 16, 16, ink)
  p.oval(x, y, 15, 15, blue)
  p.oval(x, y, 14, 14, shell)
  p.oval(x, y, 13, 13, navy)
  p.oval(x, y, 10, 10, blue)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + (m.frame * Math.PI) / 18
    const u = x + Math.round(Math.cos(a) * 10),
      v = y + Math.round(Math.sin(a) * 10)
    p.oval(u, v, 3, 3, ink)
    p.oval(u, v - 1, 2, 2, m.angry ? red : cyan)
    p.oval(u, v, 2, 2, ink)
  }
  p.oval(x, y, 5, 5, ink)
  p.oval(x, y, 3, 3, mint)
  p.oval(x, y, 1, 1, navy)
}

function face(p: Pixel, m: Movement) {
  const c = p.c
  c.save()
  c.translate(-4 + (m.cast % 2), m.hurt ? 2 : m.speak ? -1 : 0)
  facet(p, ink, [-16, -4], [-11, -17], [2, -20], [13, -15], [11, -2], [1, 5], [-9, 3])
  facet(p, blue, [-15, -6], [-10, -16], [1, -19], [11, -15], [10, -4], [5, 1], [-11, 0])
  facet(p, ink, [-14, -7], [-7, -13], [4, -14], [9, -9], [6, -2], [-1, 3], [-9, 0])
  // 听筒中梁和两端的胶木耳罩。
  facet(p, navy, [-15, -11], [-9, -23], [4, -26], [16, -21], [18, -16], [11, -12], [4, -17], [-7, -15])
  facet(p, cyan, [-14, -13], [-9, -22], [4, -25], [15, -20], [17, -16], [12, -14], [5, -19], [-8, -16])
  p.line(-10, -20, 4, -24, mint)
  p.line(4, -24, 14, -20, white)
  p.line(-5, -20, 5, -22, navy)
  for (const s of [-1, 1]) {
    const x = s * 13 + 1,
      y = -13 - s
    p.oval(x, y, 6, 5, ink)
    p.oval(x, y - 1, 5, 4, metal)
    p.oval(x + s, y, 5, 3, navy)
    p.oval(x + s * 2, y, 3, 3, cyan)
    p.oval(x + s * 2, y, 2, 2, ink)
    p.rect(x - 4, y - 4, 6, 1, shell)
    p.rect(x + s * 2, y - 1, 1, 3, magenta)
  }
  const tint = m.angry ? '#ff4448' : m.friendly ? mint : magenta
  if (m.blink || m.friendly) {
    for (const x of [-9, 0]) {
      p.line(x, -6, x + 2, m.hurt ? -4 : -8, tint)
      p.line(x + 2, m.hurt ? -4 : -8, x + 4, -6, tint)
    }
  } else {
    p.line(-12, -8, -7, -6, tint)
    p.line(-7, -6, 2, m.angry ? -11 : -8, tint)
    p.line(2, m.angry ? -11 : -8, 6, -8, tint)
    p.oval(-5, -7, 3, 3, tint)
    p.oval(-5, -7, 1, 2, white)
    p.rect(0, -6, 3, 1, tint)
    if (m.angry) p.star(-5, -7, 5, white)
  }
  if (m.speak) p.oval(-4, -2, 2, 1, mint)
  else p.rect(-6, -2, 4, 1, cyan)
  c.restore()
}

function jack(p: Pixel, x: number, y: number, hot: boolean) {
  p.rect(x - 7, y - 3, 14, 7, ink)
  p.rect(x - 7, y - 2, 6, 5, gold)
  p.rect(x - 7, y - 1, 4, 1, cream)
  p.rect(x - 4, y - 2, 1, 5, ink)
  p.rect(x - 2, y - 3, 8, 7, blue)
  p.rect(x - 2, y - 3, 6, 2, mint)
  p.rect(x + 1, y + 1, 5, 2, cyan)
  p.line(x + 5, y - 2, x + 5, y + 2, ink)
  if (hot) p.star(x - 6, y, 4, white)
}

export function reel(p: Pixel, m: Movement) {
  const wave = m.sway,
    drop = m.alone && !m.angry ? 4 : 0
  p.c.translate(0, m.float + drop - 1)
  for (let i = 0; i < 3; i++) {
    const x = 26 + wave - i * 3,
      y = 6 + i * 6
    cable(p, 7, -8, x, y, -9 + wave, i === 1 ? magenta : blue)
    cable(p, x, y, 3 + i * 6, 21 - i * 2, 5 - wave, i === 1 ? magenta : cyan)
  }
  spool(p, m)
  // 两片向斜后方漂浮的衣摆，末端分叉。
  facet(
    p,
    ink,
    [-9, -2],
    [5, -5],
    [21, 12],
    [17, 14],
    [23, 23],
    [9, 19],
    [3, 26],
    [-7, 18],
    [-16, 21],
    [-13, 10],
  )
  facet(
    p,
    blue,
    [-8, 0],
    [4, -3],
    [19, 12],
    [14, 12],
    [20, 21],
    [9, 17],
    [3, 24],
    [-7, 16],
    [-15, 19],
    [-11, 9],
  )
  facet(p, navy, [-7, 1], [6, 1], [14, 15], [7, 14], [3, 22], [-4, 15], [-11, 17])
  facet(p, mint, [3, 4], [19, 12], [13, 11], [18, 18], [7, 14])
  facet(p, purple, [0, 6], [12, 12], [7, 11], [11, 15], [1, 12])
  facet(p, cyan, [-9, 1], [-14, 18], [-7, 14], [-11, 15], [-7, 7])
  for (const s of [-1, 1]) {
    const y = 22 - s * wave
    p.rect(s * 5 - 2, 13, 4, y - 12, ink)
    p.rect(s * 5 - 1, 15, 2, y - 14, cyan)
    p.rect(s * 5 - 4, y, 7, 4, ink)
    p.rect(s * 5 - 3, y, 5, 2, magenta)
    p.rect(s * 5 - 4, y, 2, 1, white)
  }
  face(p, m)
  p.oval(-3, 3, 13, 3, navy)
  p.oval(-4, 2, 12, 2, cyan)
  p.line(-11, 2, -3, 3, mint)
  facet(p, magenta, [-5, 3], [0, 7], [-2, 13], [-7, 9])
  p.star(-3, 7, 2, white)
  const x = -18 - m.cast,
    y = 6 + drop - m.cast * 2 + wave
  cable(p, -8, 6, x, y, 7, blue)
  jack(p, x, y, m.cast > 2)
  p.oval(12, 7 + wave, 5, 4, ink)
  p.oval(12, 7 + wave, 4, 3, cyan)
  p.line(10, 5 + wave, 14, 5 + wave, white)
  for (let i = -2; i <= 1; i += 2) p.rect(9 + i, 7 + wave, 1, 3, navy)
}
