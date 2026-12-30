/** @file 信件侧面、预瞄印痕和钟表指针。预警使用空心边，实弹用高亮块面。 */
import type { Bullet } from '../../engine/index.ts'
import type { Ink } from '../../player/paint.ts'
import { Pixel, facet } from '../../kit/art/pixel.ts'
import { gold, ink, mint, orange, paper, pink, plum, red, sky, white } from './figures.ts'

export const mailKinds = ['keeper-hand', 'postmark', 'fold', 'paper-fleck', 'mail', 'return-post']

function stamp(p: Pixel, b: Bullet, warning: boolean) {
  const r = b.radius
  const u = Math.min(1, b.age / b.warning)
  if (warning) {
    const c = p.c
    c.save()
    c.globalAlpha *= 0.2
    p.oval(0, 0, r, r, red)
    c.restore()
    for (let i = 0; i < 52; i++) {
      const a = (i * Math.PI) / 26
      const bright = i / 52 < u
      if (bright || i % 2 === 0)
        p.rect(Math.cos(a) * r - 1, Math.sin(a) * r - 1, 2, 2, bright ? pink : plum)
    }
    for (let i = 0; i < 4; i++) {
      c.save()
      c.rotate((Math.PI * i) / 2)
      const d = r + Math.round((1 - u) * 14)
      p.line(d + 2, 0, d + 5, -3, paper)
      p.line(d + 2, 0, d + 5, 3, paper)
      p.rect(4, -1, 4, 2, pink)
      c.restore()
    }
  } else {
    p.oval(0, 0, r, r, white)
    p.oval(0, 0, r - 2, r - 2, red)
    p.oval(0, 0, r - 5, r - 5, pink)
    p.oval(0, 0, r - 7, r - 7, plum)
    for (let i = -1; i <= 1; i++) {
      p.line(-6, i - 6, 6, i + 6, paper)
      p.line(-6, i + 6, 6, i - 6, paper)
    }
  }
}

function pointer(p: Pixel, b: Bullet, warning: boolean) {
  const n = b.shape?.type === 'capsule' ? b.shape.length : 0
  const x = n / 2
  if (warning) {
    for (let j = -x; j < x; j += 7) p.rect(j, -1, 4, 2, pink)
    p.line(x - 8, -4, x, 0, pink)
    p.line(x - 8, 4, x, 0, pink)
    return
  }
  const color = n > 40 ? pink : gold
  p.rect(-x, -3, n, 7, white)
  p.oval(-x, 0, 3, 3, white)
  p.rect(-x, -1, n, 3, color)
  facet(p, white, [x - 9, -5], [x + 4, 0], [x - 9, 5])
  facet(p, color, [x - 8, -3], [x + 1, 0], [x - 8, 3])
}

export function paperBullet(c: Ink, b: Bullet) {
  if (!mailKinds.includes(b.kind)) return false
  c.save()
  c.translate(Math.round(b.x), Math.round(b.y))
  const p = new Pixel(c)
  const warn = b.age <= b.warning
  if (b.kind === 'postmark') stamp(p, b, warn)
  else {
    c.rotate(b.angle)
    if (b.kind === 'keeper-hand') pointer(p, b, warn)
    else if (b.kind === 'paper-fleck') {
      if (!warn) {
        facet(p, white, [-4, -1], [-1, -4], [4, 1], [0, 4])
        p.line(-3, -2, 2, 2, sky)
      }
    } else if (b.kind === 'fold') {
      if (warn) {
        for (let i = -28; i < 32; i += 7) {
          p.rect(i, -9, 4, 2, pink)
          p.rect(i, 7, 4, 2, pink)
        }
        for (let i = 0; i < 3; i++) {
          const x = 20 - Math.round(9 * (1 - b.age / b.warning)) + i * 6
          p.line(x - 4, -4, x, 0, orange)
          p.line(x - 4, 4, x, 0, orange)
        }
      } else {
        p.rect(-32, -9, 65, 18, white)
        for (let i = -32; i < 32; i += 16) {
          facet(p, sky, [i, -8], [i + 7, 7], [i + 15, -8], [i + 14, 7], [i + 1, 7])
          p.line(i, -8, i + 7, 7, ink)
          p.line(i + 7, 7, i + 15, -8, plum)
        }
      }
    } else if (b.kind === 'return-post') {
      if (!warn) {
        c.rotate(-b.angle)
        p.oval(0, 0, 7, 7, gold)
        p.oval(0, 0, 6, 6, ink)
        p.star(0, 0, 5, orange)
        p.star(0, 0, 3, white)
      }
    } else if (warn) {
      for (let i = 0; i < 2; i++) {
        const x = 8 + Math.round(b.age * 9) + i * 6
        p.line(x - 4, -4, x, 0, mint)
        p.line(x - 4, 4, x, 0, mint)
      }
    } else {
      p.rect(-8, -5, 16, 10, paper)
      p.line(-8, 4, -1, -1, orange)
      p.line(7, 4, -1, -1, orange)
      p.line(-8, -5, -1, 0, ink)
      p.line(7, -5, -1, 0, ink)
      p.oval(0, 1, 2, 2, red)
      p.rect(-1, 0, 2, 1, pink)
      p.rect(-13, 2, 3, 1, sky)
      p.rect(-15, -3, 5, 1, sky)
    }
  }
  c.restore()
  return true
}
