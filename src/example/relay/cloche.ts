/** @file 钟尾。老式台钟的上弦钥匙、两瓣钟壳、潜水头盔和手摇铃。 */
import { type Pixel, facet } from '../../kit/art/pixel.ts'
import {
  type Movement,
  cable,
  ink,
  purple,
  white,
  rust,
  brass,
  gold,
  cream,
  wine,
  red,
  pink,
  mint,
} from './pose.ts'

function bell(p: Pixel, x: number, y: number, mirror: number) {
  const c = p.c
  c.save()
  c.translate(x, y)
  c.scale(mirror, 1)
  facet(p, ink, [-6, 6], [-7, 0], [-3, -5], [3, -5], [10, -1], [11, 5], [9, 8], [4, 3])
  facet(p, brass, [-6, 3], [-5, -1], [-3, -4], [3, -4], [9, -1], [10, 4], [8, 6], [3, 2])
  facet(p, gold, [-5, 2], [-4, -1], [-2, -3], [3, -3], [8, 0], [8, 3], [4, 0])
  p.line(-2, -3, 3, -3, cream)
  p.line(-4, 0, 0, -2, white)
  p.line(0, 1, 8, 6, rust)
  p.line(6, 0, 9, 3, cream)
  p.oval(0, 4, 2, 2, ink)
  p.rect(-1, 3, 3, 3, gold)
  c.restore()
}

function helm(p: Pixel, m: Movement) {
  const c = p.c
  const x = m.hurt ? 2 : m.cast > 0 ? -2 : 0
  c.save()
  c.translate(x, m.hurt ? 1 : m.speak ? -1 : 0)
  p.rect(-2, -23, 6, 9, ink)
  p.rect(0, -23, 2, 7, gold)
  p.oval(1, -23, 4, 2, ink)
  p.oval(1, -24, 3, 1, gold)
  p.rect(-1, -25, 3, 1, cream)
  bell(p, -10 - m.cast, -18 - (m.sway % 2), -1)
  bell(p, 11 + m.cast, -17 + (m.sway % 2), 1)
  p.oval(0, -6, 17, 14, ink)
  p.oval(0, -6, 16, 13, rust)
  p.oval(-1, -7, 15, 12, brass)
  p.oval(-2, -7, 14, 12, gold)
  p.oval(-3, -7, 13, 11, cream)
  p.oval(-3, -6, 13, 11, purple)
  p.oval(-3, -6, 12, 10, ink)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    p.rect(Math.cos(a) * 11 - 3, Math.sin(a) * 9 - 6, 1, 1, i % 3 ? brass : cream)
  }
  p.line(-12, -10, -9, -13, white)
  p.rect(-8, -14, 4, 1, white)
  const look = m.angry ? red : m.friendly ? mint : gold
  for (const xx of [-9, -2]) {
    const y = m.alone && !m.angry ? -6 : -8
    if (m.blink || m.friendly) {
      p.line(xx - 1, y + 2, xx + 1, y + (m.hurt ? 3 : 1), look)
      p.line(xx + 1, y + (m.hurt ? 3 : 1), xx + 3, y + 2, look)
    } else {
      p.rect(xx, y, 3, 5, look)
      p.rect(xx, y + 1, 2, 3, white)
      if (m.angry) p.line(xx - 1, y + (xx < -4 ? -3 : -1), xx + 4, y + (xx < -4 ? -1 : -3), red)
    }
  }
  if (m.speak || m.hurt) p.oval(-5, -1, 2, 1, cream)
  else p.rect(-6, -1, 3, 1, look)
  p.oval(13, -5, 4, 6, ink)
  p.oval(13, -5, 3, 5, brass)
  p.rect(12, -8, 3, 6, rust)
  p.line(12, -6, 15, -6, gold)
  p.line(12, -4, 15, -4, gold)
  c.restore()
}

function striker(p: Pixel, m: Movement) {
  const x = -22 - m.cast,
    y = 6 - m.cast * 2 + (m.alone ? 5 : 0) + m.float
  cable(p, -8, 8, x, y, 4 - m.cast, brass)
  p.rect(x - 2, y - 10, 4, 12, ink)
  p.rect(x - 1, y - 10, 2, 7, gold)
  p.oval(x, y - 10, 5, 5, ink)
  p.oval(x, y - 10, 4, 4, rust)
  p.oval(x - 1, y - 11, 3, 3, brass)
  p.oval(x - 2, y - 12, 1, 1, cream)
  if (m.cast > 2) p.star(x - 2, y - 12, 5, white)
  p.oval(x, y, 5, 5, ink)
  p.oval(x, y, 4, 4, brass)
  for (let j = -3; j <= 2; j += 2) {
    p.rect(x - 4, y + j, 5, 2, rust)
    p.rect(x - 4, y + j, 4, 1, cream)
  }
  p.rect(x + 1, y - 4, 2, 4, gold)
}

export function cloche(p: Pixel, m: Movement) {
  p.c.translate(0, m.float + (m.alone ? 2 : 0))
  const bob = m.sway
  cable(p, 3, 8, 23 + bob, -2, 11, brass)
  p.rect(22 + bob, -4, 3, 12, gold)
  for (const d of [-1, 1]) {
    p.oval(23 + bob + d * 3, -5, 4, 4, ink)
    p.oval(23 + bob + d * 3, -5, 3, 3, gold)
    p.oval(23 + bob + d * 3, -5, 1, 1, ink)
  }
  // 围巾两端向海侧飘。
  facet(p, wine, [7, 3], [24, 4], [32, 0 + bob], [29, 8], [35, 9 + bob], [22, 14], [12, 9])
  facet(p, red, [9, 4], [24, 5], [31, 2 + bob], [27, 9], [32, 9 + bob], [22, 12], [11, 8])
  p.line(23, 6, 29, 4 + bob, pink)
  for (const s of [-1, 1]) {
    const x = s * 8,
      y = 21 + s * (bob === 3 ? 1 : 0)
    p.rect(x - 3, y - 9, 7, 9, ink)
    p.rect(x - 2, y - 6, 4, 6, rust)
    p.line(x - 1, y - 4, x - 1, y - 2, gold)
    p.oval(x - 1, y, 7, 4, ink)
    p.oval(x - 1, y, 6, 3, rust)
    p.oval(x - 3, y - 1, 4, 2, brass)
    p.rect(x - 6, y - 2, 4, 1, cream)
    p.rect(x - 7, y + 2, 12, 1, gold)
  }
  facet(p, ink, [-10, 0], [10, 0], [16, 15], [9, 18], [-11, 18], [-16, 14])
  facet(p, brass, [-9, 2], [9, 2], [14, 14], [9, 16], [-10, 16], [-14, 14])
  facet(p, rust, [0, 4], [8, 3], [13, 14], [9, 15], [3, 15])
  p.rect(-12, 13, 24, 2, gold)
  p.rect(-10, 14, 7, 1, cream)
  p.oval(-2, 10, 6, 6, ink)
  p.oval(-2, 10, 5, 5, cream)
  p.oval(-2, 10, 4, 4, wine)
  p.line(-2, 10, -2, 7, gold)
  p.line(-2, 10, 1, 10 + m.sway, white)
  p.oval(-2, 10, 1, 1, gold)
  helm(p, m)
  p.oval(1, 4, 14, 3, wine)
  p.oval(-1, 3, 13, 2, red)
  p.rect(-9, 3, 9, 1, pink)
  p.rect(5, 3, 4, 3, cream)
  striker(p, m)
  p.oval(15, 10 + m.sway, 5, 5, ink)
  p.oval(15, 10 + m.sway, 4, 4, rust)
  for (let i = -2; i <= 3; i += 2) p.rect(12, 9 + m.sway + i, 5, 1, gold)
  if (m.angry) p.star(-2, 10, 4, red)
}
