/** @file 小裁。踏脚贴地时把双翼收起，发射时纸屑跟着剪口飞出。 */
import { type Pixel, k, at, disc, tile, seam, sway, thread } from './ink.ts'
import { type Cue } from '../performance.ts'
import { signs, tailor } from './tailors.ts'
import { bill } from './shears.ts'
function fan(p: Pixel, c: Cue) {
  const { ink, pool, teal, jade, mint, ice } = k
  const w =
    c.alone || c.sleep ? 8 : c.cast ? [-6, -10, -13, -16, 5, 9, 0, -3][c.i] : sway[(c.i + 3) & 7] * 4
  for (let i = 2; i >= 0; i--) {
    const x = 24 - 4 * i,
      y = w + 6 * i - 6
    tile(p, [teal, pool, k.deep][i], ink, [-4, 0], [3, -4], [x, y], [x - 2, y + 5], [6, 6], [-4, 4])
    p.line(4, 2, x - 2, y + 2, i === 0 ? jade : teal)
    seam(p, [x - 2, y + 1], [x - 8, y + 5], mint, i, 1, 2)
  }
  p.oval(0, 0, 8, 6, ink)
  p.oval(1, 0, 7, 5, pool)
  p.oval(2, -1, 6, 4, teal)
  p.line(0, -4, 6, -2, jade)
  p.rect(1, -4, 3, 1, ice)
  disc(p, -1, 0, 3, ink, k.ochre, k.honey, ice)
}
function stream(p: Pixel, c: Cue) {
  const w = sway[c.i],
    { ink, pool, teal, mint, jade, ice } = k
  for (const j of [-1, 1]) {
    const x = j > 0 ? 40 : 36,
      y = c.alone ? 13 : 14 * j + w
    tile(
      p,
      pool,
      ink,
      [4, 0],
      [22, 3 * j],
      [x, y],
      [x - 2, y + 6 * j],
      [x + 2, y + 10 * j],
      [17, 11 * j],
      [7, 9],
    )
    p.line(12, 6 * j, x - 3, y + 5 * j, teal)
    seam(p, [18, 7 * j], [x - 3, y + 6 * j], jade, c.n)
    p.line(x - 5, y + j, x - 6, y + 4 * j, mint)
  }
  thread(p, [18, 6], [39, 6 + w], [39, -4 + w], ice)
  disc(p, 39, -4 + w, 2, k.rust, k.honey, k.bone)
}
export function snips(p: Pixel, c: Cue) {
  const low = c.alone || c.sleep
  const x = c.dx - (c.shoot ? 4 : 0),
    y = low ? 10 : c.dy + (c.hit ? 5 : 0)
  p.oval(0, 36, 17, 2, k.black)
  at(p, x, y, () => {
    stream(p, c)
    at(p, -6, 5, () => fan(p, c), true)
    for (const j of [-1, 1]) {
      p.rect(j * 6 - 1, 15, 3, 7, k.ink)
      p.rect(j * 6, 16, 1, 5, k.honey)
      p.oval(j * 6 - 2, 21, 6, 3, k.ink)
      p.oval(j * 6 - 2, 21, 5, 2, k.rust)
      p.line(j * 6 - 6, 21, j * 6 - 3, 20, k.sand)
    }
    p.oval(1, 6, 16, 14, k.ink)
    p.oval(1, 6, 15, 13, k.deep)
    p.oval(-1, 4, 14, 12, k.teal)
    p.oval(-5, 7, 10, 10, k.mint)
    p.oval(-6, 9, 8, 7, k.ice)
    for (let j = 0; j < 3; j++) seam(p, [-10, 9 + j * 2], [-3, 11 + j * 2], k.teal, j, 2, 2)
    at(p, 11, 7, () => fan(p, c))
    p.oval(-4, 3, 13, 5, k.ink)
    p.oval(-4, 2, 12, 4, k.rose)
    p.rect(-12, 4, 10, 1, k.peach)
    disc(p, 2, 6, 4, k.ink, k.rust, k.honey, k.bone)
    at(p, -10 - (c.shoot ? 4 : 0), low ? -4 : -6, () => bill(p, c))
  })
  if (c.shoot) {
    p.star(x - 39, y - 7, 5, k.ice)
    for (let i = 0; i < 6; i++) {
      const u = -44 + (i % 3) * 6 - c.i,
        v = -21 + 5 * i
      p.line(u, v, u + 3, v + 2, i % 2 ? k.honey : k.mint)
    }
  }
  signs(p, c)
}
export const scissors = () => tailor(snips)
