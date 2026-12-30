/** @file 羽笔、信封形帽沿与脸。正面和背面的帽带有不同的遮挡顺序。 */
import {
  type Pixel,
  tile,
  facet,
  pin,
  ink,
  night,
  plum,
  violet,
  deep,
  sea,
  mint,
  shadow,
  shade,
  paper,
  white,
  brick,
  red,
  brass,
  gold,
  lemon,
} from './ink.ts'
import type { Pose } from './pose.ts'

function quill(p: Pixel, t: Pose) {
  const f = Math.max(t.hat, -1 - t.y)
  tile(
    p,
    shade,
    ink,
    [5, 16],
    [11, 8],
    [16, 5 + f],
    [25, 3 + f],
    [22, 8 + f],
    [18, 10 + f],
    [21, 10 + f],
    [17, 13 + f],
    [11, 15],
    [7, 19],
  )
  facet(p, white, [8, 14], [12, 9], [17, 6 + f], [24, 4 + f], [17, 9 + f], [17, 8 + f])
  p.line(10, 13, 21, 6 + f, shadow)
  p.line(14, 12, 18, 11 + f, paper)
  p.line(6, 18, 15, 10 + f, brass)
  p.rect(11, 12, 2, 1, lemon)
}
function visor(p: Pixel, t: Pose) {
  p.oval(0, 25, 14, 11, ink)
  p.oval(0, 25, 13, 10, night)
  p.oval(-1, 26, 12, 9, plum)
  p.oval(-2, 25, 12, 9, ink)
  facet(p, night, [6, 31], [11, 26], [10, 31], [5, 33])
  const cx = t.side ? (t.walk || t.row === 'stand' ? -5 : -3) : 0
  for (const i of [-1, 1]) {
    const x = cx + i * (cx === -5 ? 4 : 5)
    const y = 25
    switch (t.eyes) {
      case 'open':
        p.rect(x - 1, y - 1, 3, 6, gold)
        p.rect(x - 1, y - 1, 3, 4, lemon)
        p.rect(x - 1, y - 1, 2, 2, white)
        p.rect(x - 1, y + 4, 2, 1, brass)
        break
      case 'closed':
        p.rect(x - 2, y + 2, 5, 1, gold)
        p.rect(x + 2 * i, y + 1, 1, 1, lemon)
        break
      case 'happy':
        p.line(x - 2, y + 2, x, y, lemon)
        p.line(x, y, x + 2, y + 2, lemon)
        p.rect(x - 1, y, 3, 1, gold)
        break
      case 'hurt':
        p.line(x - 2 * i, y, x + 2 * i, y + 4, red)
        p.line(x + 2 * i, y, x - 2 * i, y + 4, paper)
        break
      case 'focus':
        p.line(x - 2 * i, y + 1, x + 2 * i, y - 1, gold)
        p.rect(x - 1, y + 1, 3, 3, lemon)
        p.rect(x, y + 1, 1, 2, white)
    }
    p.rect(x + 2 * i - 1, 30, 3, 1, violet)
  }
  const x = cx - (cx === -5 ? 3 : t.side ? 1 : 0)
  if (t.mouth) p.rect(x - 1, 30, 3, t.mouth, red)
  facet(p, gold, [x - 2, 29], [x + 2, 29], [x, 31])
  p.rect(x - 1, 29, 2, 1, lemon)
}
function cap(p: Pixel, t: Pose) {
  const dir = t.side ? -3 : 0
  tile(p, deep, ink, [-15, 17], [-12, 12], [-2, 8], [7, 9], [15, 14], [15, 20], [10, 23], [-11, 22])
  facet(p, sea, [-14, 17], [-11, 12], [-3, 9], [6, 10], [13, 14], [4, 16])
  p.line(-11, 13, -3, 10, mint)
  p.line(-2, 10, 4, 11, mint)
  if (t.back) {
    p.oval(0, 22, 14, 11, deep)
    p.oval(0, 22, 13, 9, sea)
    p.line(-1, 14, -1, 28, deep)
    tile(p, night, ink, [-14, 23], [0, 26], [14, 23], [13, 28], [0, 31], [-13, 28])
    p.line(-13, 24, 0, 27, gold)
    p.line(13, 24, 0, 27, gold)
    p.rect(-4, 26, 8, 5, brass)
    p.rect(-3, 27, 6, 3, gold)
    p.rect(-2, 28, 4, 1, night)
    return
  }
  // 叠在深色帽檐上的信封，阴影避开双眼。
  tile(p, night, ink, [-17, 18], [-4, 15], [15, 17], [13, 21], [9, 23], [-3, 22], [-15, 23], [-20, 22])
  facet(p, gold, [-17, 18], [1, 15], [15, 17], [11, 20], [-6, 18], [-18, 20])
  p.line(-18, 21, -7, 20, plum)
  p.line(-6, 20, 6, 21, plum)
  p.line(-11, 22, 2, 21, brass)
  const a = dir - 9,
    b = dir + 9
  tile(p, shade, night, [a, 12], [dir + 1, 10], [b, 12], [b, 18], [a, 18])
  facet(p, paper, [a + 1, 13], [dir, 16], [b - 1, 12], [b - 1, 17], [a + 1, 17])
  p.line(a + 1, 13, dir, 16, shadow)
  p.line(dir, 16, b - 1, 12, shadow)
  facet(p, white, [a + 1, 12], [dir + 1, 11], [b - 1, 12], [dir, 15])
  p.rect(dir - 1, 15, 3, 3, brick)
  p.rect(dir - 1, 15, 2, 1, red)
}
export function head(p: Pixel, t: Pose) {
  p.c.save()
  p.c.translate(t.x + (t.run ? -3 : 0), t.y + (t.sleep ? Math.min(t.frame, 4) : 0))
  if (!t.back) visor(p, t)
  else p.oval(0, 25, 14, 11, ink)
  quill(p, t)
  cap(p, t)
  if (!t.back) pin(p, 12, 17)
  else pin(p, 11, 13)
  p.c.restore()
}
