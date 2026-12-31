/** @file 剪票燕。飞羽、燕尾和纸屑各用自己的相位，受击时翅尖贴近身体，失去伙伴时落地。 */
import {
  type Pixel,
  sw,
  at,
  disc,
  facet,
  tile,
  ink,
  navy,
  blue,
  sky,
  bay,
  pine,
  reef,
  teal,
  mint,
  ice,
  gold,
  amber,
  rust,
  glow,
  cream,
  white,
  red,
  brick,
  wine,
  flare,
} from './ink.ts'
import { type Cue, inspector } from './inspectors.ts'
import { clipper } from './shears.ts'

function wing(p: Pixel, c: Cue, front: boolean) {
  const s =
    c.alone || c.sleep
      ? 9
      : c.hit
        ? 7
        : c.cast
          ? [0, -4, -11, -14, 15, 9, 4, 2][c.i]
          : sw[(c.i + 3) & 7] * 5
  const size = front ? 30 : 21
  for (let j = 3; j >= 0; j--) {
    const tx = size - j * 4,
      ty = -15 + j * 8 + s
    tile(
      p,
      front ? blue : navy,
      ink,
      [0, -2],
      [tx - 8, ty],
      [tx, ty - 4],
      [tx - 2, ty + 1],
      [tx - 6, ty + 5],
      [9, 6 + j],
      [0, 5],
    )
    facet(p, front ? sky : pine, [5, 1], [tx - 8, ty + 1], [tx - 1, ty - 2], [tx - 6, ty + 3])
    p.line(tx - 8, ty + 2, tx - 3, ty, front ? ice : teal)
    p.rect(tx - 6, ty + 1, 2, 2, front ? white : mint)
  }
  tile(p, navy, ink, [-3, 1], [3, -4], [13, -5 + Math.floor(s / 2)], [10, 3], [4, 8], [-1, 6])
  p.line(0, -2, 11, -4 + Math.floor(s / 2), mint)
  disc(p, 3, 2, 5, ink, reef, teal, bay, gold)
  p.rect(2, 0, 2, 2, cream)
}
function tail(p: Pixel, c: Cue) {
  const lift = sw[(c.i + 4) & 7] - (c.alone || c.sleep ? 9 : 0)
  for (const j of [1, 0]) {
    const x = 34 - j * 11,
      y = 16 + j * 11 + lift
    tile(p, navy, ink, [4, 5], [16, 7], [x - 4, y - 4], [x + 5, y], [x, y + 3], [x - 6, y + 4], [9, 15])
    p.line(12, 10, x - 4, y + 1, reef)
    p.rect(x - 4, y + 1, 5, 2, teal)
    p.rect(x, y + 1, 3, 1, ice)
  }
}
function breast(p: Pixel, c: Cue) {
  p.oval(0, 3, 16, 14, ink)
  p.oval(-1, 3, 14, 13, navy)
  p.oval(-5, 6, 10, 10, sky)
  p.oval(-6, 5, 9, 9, white)
  p.oval(-6, 4, 12, 5, wine)
  p.oval(-7, 3, 11, 5, red)
  p.line(-14, 3, -8, 6, flare)
  const u = c.hit ? -1 : sw[c.i]
  disc(p, -8 + u, 12, 5, ink, amber, gold, glow)
  p.line(-10 + u, 12, -6 + u, 12, rust)
  p.rect(-8 + u, 13, 1, 2, navy)
  p.rect(-10 + u, 10, 3, 1, white)
  p.line(-3, 12, 10, 9, amber)
  p.rect(0, 11, 1, 2, glow)
}
export function flyer(p: Pixel, c: Cue) {
  const { dx, dy, i } = c
  const y = c.alone ? 12 : c.sleep ? 11 : dy
  const x = dx - 2
  p.oval(0, 36, 18, 2, ink)
  at(p, x, y, () => {
    tail(p, c)
    at(p, -6, 0, () => wing(p, c, false), true)
    for (const j of [-1, 1]) {
      const u = j * 5 - 2
      p.rect(u, 15, 2, 5, ink)
      p.rect(u, 16, 1, 3, amber)
      p.oval(u - 2, 20, 5, 3, ink)
      p.oval(u - 2, 20, 4, 2, gold)
      p.rect(u - 5, 19, 2, 1, cream)
      p.rect(u - 3, 21, 1, 1, brick)
    }
    breast(p, c)
    at(p, 9, 0, () => wing(p, c, true))
    at(p, c.shoot ? -10 : -6, c.alone ? -3 : -6, () => clipper(p, c))
  })
  if (c.shoot) {
    p.star(-42, -5, 4, cream)
    for (let j = 0; j < 5; j++) p.rect(-45 + ((j * 7 + i) % 15), j * 6 - 15, 2, 3, j % 2 ? red : gold)
  } else if (!c.sleep && !c.alone) {
    p.star(26, -17 + sw[i], c.grin ? 3 : 1, mint)
    p.rect(34, -9 + dy, 2, 1, ice)
  }
  if (c.hit) p.star(-18, -24, 4, white)
}
export const punch = () => inspector(flyer)
