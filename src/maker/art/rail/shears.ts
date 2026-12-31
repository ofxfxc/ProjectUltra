/** @file 剪票燕的头、票夹与纸片。上下喙有独立的铰链，出招先咬合再弹出票屑。 */
import {
  type Pixel,
  at,
  disc,
  box,
  tile,
  facet,
  ink,
  navy,
  blue,
  sky,
  bay,
  reef,
  teal,
  mint,
  ice,
  amber,
  gold,
  rust,
  glow,
  cream,
  white,
  red,
  brick,
  wine,
  flare,
  sw,
} from './ink.ts'
import type { Cue } from './inspectors.ts'

function bill(p: Pixel, c: Cue) {
  const gap = c.hit ? 4 : c.cast ? [0, 2, 5, 8, 0, 0, 1, 0][c.i] : c.cry ? 5 : c.sleep ? 3 : 1
  tile(p, rust, ink, [-3, 0], [-2, 6], [-8, 6], [-17, 4 + gap], [-17, 2 + gap], [-9, 2])
  p.line(-16, 3 + gap, -8, 3, glow)
  if (gap > 2) p.line(-12, 3, -7, 3, wine)
  if (!c.hit && !c.alone && !c.shoot) {
    const end = c.cry ? -24 : -21
    box(p, end, 1, 13, 4, ink, cream)
    p.rect(end + 1, 2, 2, 2, red)
    p.rect(end + 4, 2, 5, 1, rust)
    p.rect(end + 2, 4, 1, 1, white)
  }
  tile(
    p,
    amber,
    ink,
    [-2, -3],
    [-5, -5],
    [-16, -5],
    [-19, -2],
    [-19, 1],
    [-16, 1],
    [-14, 0],
    [-10, 0],
    [-7, 2],
    [-2, 2],
  )
  p.rect(-16, -4, 9, 2, glow)
  p.rect(-17, -3, 4, 1, white)
  p.rect(-12, -2, 4, 1, brick)
  p.rect(-17, 0, 2, 2, ink)
  disc(p, -3, 1, 5, ink, rust, gold, glow)
  disc(p, -3, 1, 2, navy, blue, white)
  p.line(-4, 2, -2, 0, ice)
}
export function clipper(p: Pixel, c: Cue) {
  const h = c.alone ? 6 : sw[c.i]
  tile(
    p,
    teal,
    ink,
    [-4, -7],
    [-2, -12],
    [4, -17 + h],
    [14, -20 + h],
    [11, -15 + h],
    [13, -15 + h],
    [8, -10],
    [3, -7],
  )
  p.line(0, -12, 11, -18 + h, ice)
  p.rect(7, -17 + h, 2, 3, gold)
  tile(
    p,
    red,
    ink,
    [-5, -8],
    [-3, -13],
    [0, -18 + h],
    [5, -20 + h],
    [4, -15 + h],
    [6, -14 + h],
    [0, -10],
  )
  p.line(-2, -12, 3, -18 + h, flare)
  tile(p, navy, ink, [0, -3], [14, -9], [20, -8], [15, -4], [9, -1], [6, 5])
  p.line(11, -5, 17, -8, sky)
  p.oval(0, 0, 14, 12, ink)
  p.oval(0, -1, 13, 10, bay)
  p.oval(0, -3, 12, 9, navy)
  p.line(-9, -8, -3, -11, reef)
  p.line(-4, -11, 6, -10, teal)
  p.rect(1, -11, 4, 1, ice)
  tile(p, cream, ink, [-12, 0], [-4, 1], [5, -1], [15, -5], [13, 2], [6, 8], [0, 11], [-10, 8])
  facet(p, white, [-9, 1], [1, 1], [13, -3], [10, 2], [4, 6], [-5, 7])
  p.oval(-1, -3, 9, 7, ink)
  if (!(c.blink || c.sleep || c.grin || c.hit)) {
    p.oval(-2, -3, 5, 6, cream)
    p.oval(-1, -4, 4, 5, white)
    p.oval(-4, -3, 3, 5, c.shoot ? red : teal)
    p.oval(-4, -3, 2, 4, navy)
    p.rect(-5, -6, 2, 2, white)
    p.rect(-3, 0, 2, 1, ice)
  } else {
    const s = c.hit || c.sleep ? 2 : -2
    p.line(-7, -3, -2, -3 + s, ice)
    p.line(-2, -3 + s, 3, -3, ice)
  }
  const a = c.alone ? -10 : c.cast ? -5 : -7
  p.line(-9, a, 5, c.alone ? -6 : -9, ink)
  p.line(-8, a - 1, 6, c.alone ? -7 : -10, sky)
  disc(p, 9, -2, 4, navy, reef, teal, mint, ice)
  at(p, -6, 3, () => bill(p, c))
  if (c.alone) {
    p.oval(0, 3, 2, 2, teal)
    p.rect(0, 3, 1, 1, white)
  }
  if (c.grin) p.star(5, 3, 2, gold)
}
