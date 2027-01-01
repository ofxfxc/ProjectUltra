/** @file 木轴和单片镜。线绕过两端木盘，透出两只眼睛和一排活动线脚。 */
import { type Cue } from '../performance.ts'
import { type Pixel, k, disc, at, tile, thread, seam, sway } from './ink.ts'
import { eye, pinhead } from './tailors.ts'
function wood(p: Pixel, y: number) {
  const { ink, bark, rind, rust, ochre, honey, sand } = k
  p.oval(0, y + 3, 18, 5, ink)
  p.oval(0, y + 2, 17, 5, rind)
  p.oval(0, y + 1, 18, 5, bark)
  p.oval(0, y, 17, 5, ochre)
  p.oval(-2, y, 14, 4, rust)
  p.oval(-2, y, 12, 3, ochre)
  p.line(-13, y + 3, -4, y + 5, honey)
  p.rect(-10, y + 3, 4, 1, sand)
  p.rect(0, y + 6, 8, 1, rust)
  p.rect(11, y + 4, 3, 1, k.bark)
}
function hat(p: Pixel, c: Cue) {
  const { ink, night, slate, grape, rose, peach } = k
  const x = 7 + sway[c.i]
  p.line(7, -13, x + 7, -25, k.zinc)
  pinhead(p, x + 7, -25)
  p.line(-5, -12, -12, -23, k.silver)
  disc(p, -12, -23, 3, ink, k.ochre, k.bone)
  p.oval(2, -14, 12, 3, ink)
  tile(p, night, ink, [-7, -14], [-7, -21], [-4, -25], [4, -26], [9, -23], [11, -15], [7, -13])
  p.oval(0, -21, 6, 4, slate)
  p.oval(-1, -22, 4, 2, grape)
  p.line(-4, -23, -1, -24, k.lavender)
  p.line(-6, -18, 10, -19, rose)
  p.line(-6, -17, 10, -18, k.brick)
  p.rect(-4, -18, 3, 1, peach)
  p.line(-7, -15, 10, -16, slate)
  p.rect(-6, -14, 4, 1, k.iris)
}
export function spindle(p: Pixel, c: Cue) {
  const { black, ink, port, brick, rose, peach, apricot, pink, bark, plum, honey, sand, bone } = k
  wood(p, 10)
  p.rect(-15, -10, 31, 20, ink)
  p.oval(0, 6, 15, 7, bark)
  for (let i = 0; i < 10; i++) {
    const y = -9 + i * 2
    const bend = i % 3
    p.rect(-14, y, 29, 2, i % 2 ? bark : brick)
    p.line(-14, y - 1 + bend, 9, y + 1, rose)
    p.rect(9, y, 3, 2, brick)
    p.rect(-11, y, 3, 1, i % 2 ? peach : pink)
    p.rect(-12, y - 1, 2, 1, apricot)
    if (!i || i === 9) p.rect(-7, y, 9, 1, peach)
  }
  p.oval(-2, 1, 13, 9, bark)
  p.oval(-3, 0, 12, 9, port)
  p.oval(-4, 0, 11, 8, black)
  at(p, -10, -1, () => eye(p, c))
  const cx = c.hit ? 6 : 2,
    cy = c.hit ? 3 : -2
  thread(p, [cx + 3, cy], [14, 19], [15, 1], honey)
  disc(p, cx, cy, 8, ink, k.rust, honey, plum, k.deep)
  disc(p, cx - 1, cy, 5, k.night, ink)
  at(p, cx, cy, () => eye(p, c, true))
  p.rect(cx - 5, cy - 4, 2, 3, k.ice)
  p.rect(cx - 3, cy - 5, 2, 1, bone)
  p.rect(cx + 4, cy + 4, 2, 1, k.honey)
  const m = c.cry || c.grin
  if (m) {
    tile(p, k.paper, ink, [-11, 4], [-4, 5], [-1, 4], [-3, 8], [-8, 8])
    if (c.cry) p.rect(-8, 6, 5, 2, rose)
    else seam(p, [-9, 6], [-3, 6], bark, 1, 1, 2)
  } else if (c.alone) {
    p.line(-10, 7, -7, 5, bone)
    p.line(-7, 5, -3, 7, bone)
  } else seam(p, [-10, 5], [-4, 6], sand, 0, 2, 1)
  if (c.alone) {
    const y = 4 + c.i
    p.rect(-12, y - 1, 2, 2, k.mint)
    p.rect(-12, y + 1, 1, 1, k.ice)
  }
  wood(p, -14)
  at(p, c.hit ? 4 : 0, c.hit ? -5 : 0, () => hat(p, c))
}
