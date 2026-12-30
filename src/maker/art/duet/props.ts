/** @file 丝绒座椅和戴礼帽的验票机。动作和发声标记均在图集中，不需要专用渲染器。 */
import { strip } from '../strip.ts'
import { stageCredit } from './hall.ts'
import {
  type Pixel,
  pin,
  tile,
  facet,
  soot,
  ink,
  night,
  coal,
  fig,
  wine,
  blush,
  silk,
  brass,
  red,
  honey,
  sun,
  lemon,
  paper,
  white,
  mint,
  deep,
} from './palette.ts'

function chair(p: Pixel, x: number) {
  p.c.save()
  p.c.translate(x, 4)
  for (const i of [-8, 6]) {
    p.rect(i, 15, 3, 9, soot)
    p.rect(i + 1, 15, 1, 7, honey)
    p.rect(i - 1, 21, 5, 2, brass)
    p.rect(i, 21, 3, 1, sun)
  }
  p.oval(0, 6, 9, 8, soot)
  p.oval(0, 6, 8, 7, brass)
  p.oval(0, 7, 7, 7, fig)
  p.rect(-9, 5, 19, 12, soot)
  p.rect(-8, 4, 17, 12, brass)
  p.rect(-7, 4, 15, 11, fig)
  p.rect(-6, 2, 13, 11, wine)
  p.line(-6, 2, -3, 0, red)
  p.line(-3, 0, 4, 0, blush)
  p.rect(-5, 4, 1, 6, red)
  p.rect(-1, 6, 2, 2, fig)
  p.rect(0, 6, 1, 1, honey)
  p.rect(6, 3, 1, 10, brass)
  p.rect(-9, 12, 19, 8, soot)
  p.rect(-8, 13, 17, 6, fig)
  p.rect(-7, 13, 15, 4, wine)
  p.rect(-7, 16, 15, 1, red)
  p.rect(-7, 17, 15, 1, honey)
  for (const i of [-10, 8]) {
    p.rect(i, 10, 3, 8, soot)
    p.rect(i + 1, 11, 1, 6, brass)
    p.oval(i + 1, 11, 2, 1, brass)
    p.rect(i, 10, 3, 1, sun)
  }
  p.c.restore()
}
export function seats() {
  return strip(
    {
      w: 72,
      h: 28,
      count: 1,
      paint(p) {
        chair(p, 12)
        chair(p, 36)
        chair(p, 60)
      },
    },
    { idle: [[0], 1] },
    stageCredit,
  )
}

function booth(p: Pixel, n: number) {
  const speak = n >= 4,
    dy = [1, 0, 0, 1][n % 4]
  p.oval(31, 60, 21, 3, soot)
  for (const x of [18, 36]) {
    p.rect(x, 53, 10, 8, soot)
    p.rect(x + 1, 55, 8, 5, brass)
    p.rect(x + 1, 56, 7, 2, sun)
  }
  p.c.save()
  p.c.translate(0, dy)
  // 手摇曲柄
  p.rect(43, 37, 12, 4, soot)
  p.rect(43, 38, 10, 2, brass)
  const arm = [-7, -4, 6, 1][n % 4]
  const cy = 39 + arm
  p.line(53, 38, 56, cy, soot)
  p.line(54, 38, 57, cy, sun)
  p.oval(56, cy, 4, 3, soot)
  p.oval(56, cy - 1, 3, 2, red)
  p.rect(55, cy - 2, 3, 1, silk)
  // 漆箱、活字窗、吐票口
  p.rect(13, 25, 35, 31, soot)
  p.rect(14, 24, 33, 30, brass)
  p.rect(15, 27, 31, 26, fig)
  p.rect(16, 28, 29, 24, wine)
  p.rect(16, 40, 29, 2, fig)
  for (const x of [16, 42]) {
    p.rect(x, 25, 3, 28, brass)
    p.rect(x, 25, 1, 28, sun)
    for (const y of [29, 49]) p.rect(x + 1, y, 1, 1, lemon)
  }
  p.rect(18, 25, 25, 15, soot)
  p.rect(19, 27, 23, 12, honey)
  p.rect(20, 28, 21, 10, ink)
  p.rect(20, 28, 21, 2, night)
  for (const x of [24, 34]) {
    if (n === 3) p.rect(x - 1, 34, 5, 1, mint)
    else {
      p.rect(x, 31, 3, 5, mint)
      p.rect(x, 31, 2, 2, white)
    }
  }
  p.rect(20, 42, 21, 7, brass)
  p.rect(21, 43, 19, 5, soot)
  p.rect(23, 44, 15, speak ? 2 : 1, speak ? blush : deep)
  const len = speak ? 6 + (n % 3) : 3
  p.rect(25, 46, 12, len + 1, fig)
  p.rect(26, 46, 10, len, paper)
  p.rect(27, 47, 8, 1, red)
  if (speak) {
    p.rect(27, 49, 1, len - 4, honey)
    p.rect(33, 49, 1, len - 4, honey)
    p.star(30, 50, 1, red)
  }
  p.c.restore()
  // 歪礼帽
  p.c.save()
  p.c.translate(0, speak && n % 2 ? 0 : dy + 2)
  tile(p, coal, soot, [16, 9], [29, 5], [42, 5], [41, 20], [21, 22])
  facet(p, night, [18, 10], [22, 8], [26, 21], [22, 21])
  p.line(23, 8, 26, 19, '#575380')
  tile(p, wine, soot, [19, 17], [42, 14], [42, 18], [20, 21])
  p.line(21, 18, 41, 15, red)
  tile(p, ink, soot, [9, 23], [15, 20], [45, 16], [52, 18], [44, 24], [20, 27], [10, 25])
  p.line(11, 23, 47, 18, brass)
  p.line(14, 24, 38, 21, sun)
  pin(p, 37, 17)
  p.c.restore()
}
export function ticket() {
  return strip(
    { w: 64, h: 64, count: 8, paint: booth },
    {
      idle: [[0, 1, 2, 1, 0, 3, 0, 1], 5],
      talk: [[4, 5, 6, 7], 11],
      speak: [[5, 4, 5, 6], 8],
      punch: [[0, 3, 5, 6, 7, 5, 3, 0], 10, false],
    },
    stageCredit,
  )
}
