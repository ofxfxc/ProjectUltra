/** @file 小车、链盘、前篮与车铃。车轮贴地，只有铃和丝带在动。 */
import { strip } from '../strip.ts'
import {
  type Pixel,
  tile,
  ink,
  night,
  blue,
  deep,
  sea,
  ice,
  shade,
  white,
  mint,
  red,
  pink,
  gold,
  lemon,
  sienna,
  brass,
  brick,
} from '../iris/ink.ts'

function wheel(p: Pixel, x: number) {
  const y = 34
  p.oval(x, y, 10, 10, ink)
  p.oval(x, y, 9, 9, blue)
  p.oval(x, y, 8, 8, shade)
  p.oval(x, y, 7, 7, night)
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI) / 5
    p.line(x - Math.cos(a) * 7, y - Math.sin(a) * 7, x + Math.cos(a) * 7, y + Math.sin(a) * 7, blue)
  }
  p.oval(x, y, 2, 2, ink)
  p.oval(x, y, 1, 1, brass)
}
function frame(p: Pixel, n: number) {
  p.oval(27, 44, 24, 2, ink)
  wheel(p, 13)
  wheel(p, 39)
  function beam(x: number, y: number, u: number, v: number) {
    p.line(x, y - 1, u, v - 1, ink)
    p.line(x, y + 1, u, v + 1, ink)
    p.line(x + 1, y, u + 1, v, deep)
    p.line(x, y, u, v, sea)
    p.line(x - 1, y, u - 1, v, mint)
  }
  beam(13, 34, 18, 23)
  beam(18, 23, 33, 22)
  beam(17, 19, 24, 35)
  beam(24, 35, 35, 23)
  beam(39, 34, 31, 15)
  p.line(13, 33, 25, 33, ink)
  p.line(13, 35, 25, 37, ink)
  p.line(13, 34, 25, 35, white)
  p.oval(24, 35, 3, 3, ink)
  p.oval(24, 35, 2, 2, shade)
  p.line(23, 33, 25, 39, ink)
  p.line(25, 39, 29, 39, brass)
  p.oval(16, 19, 5, 2, ink)
  p.line(12, 18, 20, 18, brick)
  p.line(12, 17, 18, 17, pink)
  p.rect(5, 20, 11, 2, ink)
  p.rect(6, 20, 10, 1, brass)
  p.rect(4, 21, 2, 3, red)
  tile(p, brass, ink, [35, 16], [49, 15], [47, 23], [37, 24])
  for (let i = 0; i < 4; i++) p.line(37 + 3 * i, 17, 38 + 2 * i, 22, sienna)
  p.line(36, 19, 48, 18, gold)
  p.line(37, 21, 47, 20, gold)
  tile(p, white, ink, [37, 14], [42, 11], [45, 15], [40, 16])
  p.line(38, 15, 41, 13, shade)
  p.line(36, 16, 49, 15, gold)
  p.rect(26, 14, 9, 3, ink)
  p.rect(27, 14, 6, 1, ice)
  p.oval(31, 13, 3, 2, ink)
  p.oval(31, 13, 2, 1, gold)
  p.line(30, 12, 31, 12, white)
  p.line(32, 17, 24, 20 + (n % 3), ink)
  p.line(32, 16, 24, 19 + (n % 3), red)
  p.line(32, 16, 25, 16 - (n % 3), pink)
  if (n > 1) p.star(29, 8, [0, 0, 1, 2, 3, 2][n], lemon)
}
export function bicycle() {
  const paint = (p: Pixel, n: number) => {
    p.c.save()
    p.c.translate(0, 2)
    frame(p, n)
    p.c.restore()
  }
  return strip(
    { w: 54, h: 50, count: 6, paint },
    {
      idle: [[0, 1, 2, 1], 4],
      on: [[1, 2, 3, 4, 5, 3], 7],
      ring: [[0, 1, 3, 4, 5, 1], 9, false],
    },
  )
}
