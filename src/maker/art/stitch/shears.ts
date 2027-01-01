/** @file 小裁的喙是一把剪刀。剪口与把手绕同一枚铆钉开合，远端随着蓄力抬起。 */
import { type Pixel, k, at, disc, tile, thread, sway } from './ink.ts'
import { type Cue } from '../performance.ts'
import { eye } from './tailors.ts'
function loopHandle(p: Pixel, x: number, y: number, far: boolean) {
  const { ink, ochre, honey, sand, rind, rust, pool } = k
  const r = far ? 8 : 10
  thread(p, [2, -1], [x - 6, y - 1], [x, y], ink)
  tile(p, far ? rust : ochre, ink, [0, -1], [x - 2, y - 4], [x, y], [2, 3])
  for (const [j, color] of [
    ink,
    rind,
    far ? rust : honey,
    far ? ochre : sand,
    rind,
    ink,
    pool,
    k.night,
  ].entries()) {
    p.oval(x, y, r - j, r + 3 - j, color)
  }
  p.line(x - r + 2, y + 4, x - 3, y + r - 1, far ? rust : k.ochre)
  p.line(x - 3, y - r - 1, x + 1, y - r - 2, far ? honey : k.bone)
  p.rect(x - r + 3, y - r + 1, 2, 3, far ? ochre : k.bone)
}
export function bill(p: Pixel, c: Cue) {
  const { ink, lead, blue, zinc, silver, ice, paper, teal, pool, jade } = k
  const open = c.cast
    ? [4, 6, 9, 13, 0, 0, 2, 4][c.i]
    : c.cry
      ? 7
      : c.sleep || c.alone
        ? 0
        : c.hit
          ? 9
          : 3
  const down = c.alone ? 6 : c.hit ? -5 : c.sleep ? 4 : 0
  loopHandle(p, 7, -18 - Math.round(open * 0.25), true)
  loopHandle(p, 17 + Math.round(open * 0.28), -12 + Math.round(open * 0.3), false)
  const x = -24,
    y = down
  tile(p, blue, ink, [4, -1], [-4, -2], [x, y + open + 2], [-13, y + open + 3], [-2, 4], [2, 3])
  p.line(-5, 0, x + 3, y + open + 2, silver)
  p.line(-5, 2, -14, y + open + 1, zinc)
  tile(p, silver, ink, [4, 1], [0, -5], [-10, -4], [x, y - open - 1], [-11, y - open + 2], [0, 4])
  p.line(-2, 0, x + 2, y - open - 1, ice)
  p.line(-4, 1, -13, y - open + 1, blue)
  p.line(-10, -3, -6, -3, paper)
  p.oval(3, 1, 10, 9, ink)
  p.oval(3, 0, 9, 8, pool)
  p.oval(2, -1, 7, 7, teal)
  p.oval(1, -1, 6, 7, jade)
  p.oval(-1, -1, 5, 6, lead)
  p.oval(-1, 0, 4, 5, ink)
  at(p, -1, 0, () => eye(p, c, true))
  tile(p, pool, ink, [-9, -7], [-4, -5], [7, -10], [4, -5], [-3, -4])
  p.line(-4, -6, 4, -8, k.mint)
  disc(p, 10, 2, 5, ink, k.rust, k.honey, k.ochre, k.sand)
  p.line(9, 3, 11, 1, k.rind)
  p.rect(7, 0, 2, 1, k.bone)
  if (c.alone) p.rect(-3, 5 + sway[c.i], 1, 3, k.ice)
}
