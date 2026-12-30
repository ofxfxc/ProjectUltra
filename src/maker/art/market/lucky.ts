/** @file 存档点的招财猫。金铃和尾尖随抬爪动作错开，星点在最高帧发亮。 */
import {
  type Pixel,
  at,
  disc,
  tile,
  box,
  swing,
  ink,
  iris,
  plum,
  maroon,
  red,
  apricot,
  peach,
  bronze,
  gold,
  butter,
  light,
  white,
  rose,
} from './ink.ts'

function ear(p: Pixel, patch: boolean) {
  tile(p, patch ? bronze : light, ink, [2, -6], [9, -12], [11, -8], [10, 1])
  tile(p, patch ? apricot : rose, patch ? apricot : rose, [5, -5], [9, -10], [9, -5])
}
export function lucky(p: Pixel, i: number) {
  const v = swing[i]
  p.oval(24, 45, 20, 2, iris)
  box(p, 9, 37, 31, 9, ink, maroon)
  p.rect(10, 39, 29, 2, red)
  p.rect(12, 44, 25, 1, apricot)
  for (let j = 0; j < 5; j++) p.rect(12 + j * 5, 41, 3, 1, gold)
  // 尾巴靠右蜷起，和招财的左爪反相。
  for (const [n, c] of [ink, light, peach].entries()) {
    p.oval(35, 34, 5 - n, 3 - n, c)
    p.oval(38, 31 + v, 3 - n, 5 - n, c)
  }
  p.rect(37, 29 + v, 4, 2, bronze)
  disc(p, 24, 30, 11, ink, peach, light)
  p.oval(24, 31, 7, 7, white)
  for (const x of [17, 31]) {
    p.oval(x, 38, 5, 2, ink)
    p.oval(x, 37, 4, 2, light)
    p.rect(x + 1, 38, 1, 2, peach)
  }
  disc(p, 25, 32, 6, ink, bronze, gold, butter)
  p.star(25, 32, 3, white)
  p.rect(24, 32, 2, 1, apricot)
  p.oval(32, 30, 4, 5, ink)
  p.oval(32, 30, 3, 4, light)
  p.oval(31, 30, 2, 2, white)
  p.rect(32, 32, 1, 1, bronze)
  at(p, 24, 18 + (v < 0 ? 1 : 0), () => {
    at(p, 0, 0, () => ear(p, true))
    at(p, 0, 0, () => ear(p, false), true)
    p.oval(0, 1, 12, 9, ink)
    p.oval(0, 1, 11, 8, peach)
    p.oval(0, 0, 11, 7, light)
    p.oval(0, 1, 9, 6, white)
    p.oval(5, -4, 4, 2, apricot)
    p.oval(-6, -4, 3, 2, plum)
    for (const a of [-1, 1]) {
      p.line(a * 3, 0, a * 4, -1, ink)
      p.line(a * 4, -1, a * 6, 0, ink)
      p.rect(a * 7 - 1, 2, 3, 1, rose)
      p.line(a * 10, 1, a * 13, 0, ink)
      p.line(a * 10, 3, a * 13, 4, ink)
    }
    p.rect(-1, 1, 3, 1, maroon)
    p.line(-3, 3, -1, 3, plum)
    p.line(1, 3, 3, 3, plum)
    p.rect(0, 2, 1, 1, ink)
    p.rect(-6, 8, 13, 2, maroon)
    p.rect(-5, 8, 11, 1, red)
    disc(p, 0, 9, 2, bronze, gold)
  })
  const y = 21 - 3 * v
  p.oval(13, 28, 4, 6, ink)
  p.line(13, 28, 9, y, ink)
  p.rect(7, y, 6, 30 - y, ink)
  p.rect(8, y, 4, 29 - y, peach)
  p.oval(13, 27, 3, 5, light)
  disc(p, 10, y, 5, ink, peach, white)
  p.rect(8, y - 3, 1, 2, bronze)
  p.rect(11, y - 3, 1, 2, bronze)
  if (i % 4 === 2) p.star(39, 9, 3, gold)
  if (v >= 0) p.star(6, 6, 1 + v, butter)
}
