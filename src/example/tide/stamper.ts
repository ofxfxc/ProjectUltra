/** @file 会回弹的退件戳。把手、弹簧和橡皮底座在真正落印的那一刻压紧。 */
import { Pixel, facet } from '../../kit/art/pixel.ts'
import { ink, plum, mint, gold, paper, pink, red, orange, coal, sky, white } from './figures.ts'
import type { DeliveryPose } from './carrier.ts'
const wood = '#ad3451',
  edge = '#fc9e6c',
  shade = '#512148'

function ear(p: Pixel, y: number, flap: number) {
  const tip = y - 8 + flap * 2
  facet(
    p,
    ink,
    [10, y - 1],
    [25, y - 3],
    [33, tip - 4],
    [33, tip],
    [29, tip + 5],
    [32, tip + 5],
    [26, y + 6],
    [14, y + 6],
  )
  facet(
    p,
    paper,
    [12, y],
    [25, y - 2],
    [31, tip - 2],
    [30, tip + 2],
    [23, y + 2],
    [29, tip + 6],
    [25, y + 4],
    [13, y + 5],
  )
  p.line(12, y, 24, y - 2, white)
  p.line(12, y + 4, 21, y + 3, edge)
  p.line(21, y + 3, 25, y + 2, orange)
}

function handle(p: Pixel, compressed: number) {
  const c = p.c
  p.rect(-5, -16, 11, 15, ink)
  for (let i = 0; i < 5; i++) {
    p.rect(-5, -14 + i * 2, 11, 1, plum)
    p.rect(-4, -14 + i * 2, 6, 1, sky)
  }
  c.save()
  c.translate(0, compressed)
  p.oval(0, -23, 12, 7, ink)
  p.oval(0, -23, 11, 6, wood)
  p.oval(-1, -24, 10, 5, red)
  p.oval(-3, -25, 7, 3, pink)
  p.line(-8, -25, -5, -27, white)
  p.rect(-5, -27, 4, 1, paper)
  facet(p, ink, [-9, -19], [8, -19], [5, -16], [5, -11], [-6, -11], [-6, -16])
  facet(p, wood, [-7, -19], [6, -19], [4, -16], [4, -12], [-5, -12], [-5, -16])
  p.rect(-6, -19, 7, 1, red)
  p.rect(-4, -17, 3, 5, pink)
  p.rect(-7, -13, 15, 4, ink)
  p.rect(-6, -12, 13, 2, orange)
  p.rect(-6, -12, 9, 1, gold)
  c.restore()
}

function tread(p: Pixel, d: number, wet: string) {
  const c = p.c
  for (let i = -2; i <= 2; i++) {
    p.rect(i * 6 - 2, 6, 5, 11, ink)
    p.rect(i * 6 - 1, 6, 3, 10, shade)
    p.rect(i * 6 - 1, 8, 1, 6, pink)
  }
  c.save()
  c.translate(0, d)
  facet(p, ink, [-17, 11], [16, 11], [22, 15], [22, 22], [19, 24], [-19, 24], [-22, 22], [-22, 15])
  facet(p, red, [-16, 12], [16, 12], [20, 15], [20, 19], [-20, 19], [-20, 15])
  p.rect(-19, 15, 39, 4, wood)
  p.rect(-20, 15, 41, 2, pink)
  p.rect(-20, 16, 24, 1, edge)
  p.line(-16, 12, -20, 15, gold)
  p.rect(-21, 19, 43, 2, orange)
  p.rect(-20, 19, 17, 1, gold)
  p.rect(-19, 22, 39, 2, ink)
  p.rect(-18, 23, 37, 1, wet)
  for (let i = -3; i <= 3; i++) p.rect(i * 5, 22, 2, 1, wet)
  c.restore()
}

export function stamper(p: Pixel, m: DeliveryPose) {
  const c = p.c
  const cpress = m.fall ? 5 : Math.max(0, m.arm) * 2
  const bob = m.flying + m.beat - 1
  const wet = m.friendly ? mint : pink
  p.oval(0, 30, 18, 2, ink)
  c.save()
  c.translate(0, bob + 2 * m.arm)
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    ear(p, -2, m.tired ? 3 : m.flying)
    c.restore()
  }
  handle(p, cpress)
  const down = m.fall ? 0 : Math.min(3, m.arm + 1)
  tread(p, down, wet)
  c.translate(0, cpress)
  p.oval(0, 1, 18, 11, ink)
  p.oval(0, 1, 17, 10, wood)
  p.oval(-1, 0, 16, 9, red)
  p.oval(-2, 0, 13, 8, gold)
  p.oval(-2, 0, 12, 7, coal)
  p.oval(-2, 0, 11, 6, ink)
  for (const i of [-1, 1]) {
    const x = -2 + i * 5
    p.rect(x - 1, -2, 3, m.blink || m.fall || m.tired ? 1 : 5, wet)
    p.rect(x - 1, -2, 2, 1, white)
    if (!m.friendly && !m.fall && !m.blink && !m.tired) {
      p.line(x + i * 4, -4, x - i * 3, m.angry ? 1 : -1, ink)
      p.line(x + i * 4, -3, x - i * 3, m.angry ? 2 : 0, m.angry ? orange : paper)
    }
    p.rect(i * 16 - 1, -3, 3, 7, ink)
    p.rect(i * 16 - 1, -2, 3, 4, orange)
    p.rect(i * 16 - 1, -2, 3, 1, gold)
  }
  p.rect(-4, 4, 5, m.talk ? 2 : 1, m.talk ? pink : paper)
  if (m.friendly) for (const sign of [-1, 1]) p.line(-2 + sign * 2, 4, -2 + sign * 3, 3, mint)
  c.restore()
  if (m.arm > 1) {
    for (const sign of [-1, 1])
      for (let j = 0; j < 3; j++) p.line(sign * (24 + j), 26 - j * 3, sign * (27 + j), 24 - j * 4, wet)
  }
}
