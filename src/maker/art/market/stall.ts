/** @file 团子摊与入场处。摊头用食物和票根做招牌，三种语言共享一套图。 */
import {
  type Pixel,
  sheet,
  tile,
  box,
  disc,
  at,
  swing,
  octave,
  ink,
  iris,
  plum,
  night,
  wine,
  maroon,
  red,
  apricot,
  peach,
  bronze,
  gold,
  butter,
  light,
  white,
  pool,
  bay,
  jade,
  mint,
  ice,
  rose,
} from './ink.ts'
import { frame, awning, counter } from './canopy.ts'

function skewer(p: Pixel, x: number, y: number, n: number) {
  for (let j = 0; j < 2; j++) p.line(x - 9 + j, y + 10, x + 9 + j, y - 10, j ? gold : bronze)
  for (const [j, c] of [mint, light, rose].entries()) {
    disc(p, x - 5 + j * 5, y + 6 - j * 6, 5, ink, bronze, c)
    p.rect(x - 7 + j * 5, y + 4 - j * 6, 3, 2, white)
  }
  if (n === 3) p.star(x + 8, y - 7, 2, white)
}
function emblem(p: Pixel, cool: boolean, n: number) {
  disc(p, 60, 18, 18, ink, bronze, gold, cool ? pool : wine)
  disc(p, 60, 18, 12, cool ? bay : maroon)
  for (const a of [0, 1, 2, 3]) {
    const rad = Math.PI * (0.25 + a * 0.5)
    p.star(Math.round(60 + 13 * Math.cos(rad)), Math.round(18 + 13 * Math.sin(rad)), 1, butter)
  }
  if (!cool) skewer(p, 60, 18, n)
  else {
    tile(p, mint, ink, [49, 17], [67, 10], [71, 20], [53, 27])
    p.line(52, 18, 65, 13, light)
    p.line(53, 19, 66, 14, ice)
    p.line(64, 13, 66, 19, pool)
    p.line(55, 23, 62, 20, bay)
    p.star(58, 19, 2, white)
    p.rect(67, 17, 3, 2, bay)
  }
  p.rect(57, 1, 7, 1, butter)
  p.star(46, 9, 2, light)
}
export function sweetShop(p: Pixel, n: number) {
  // 炊烟在招牌下面消散，悬签从布帘后露出来。
  frame(p, false)
  for (const i of [0, 1])
    at(
      p,
      i ? 94 : 26,
      0,
      () => {
        p.rect(13, 37, 1, 15, ink)
        p.rect(12, 51, 3, 3, maroon)
        p.rect(11, 48, 5, 4, wine)
        p.rect(12, 48, 3, 2, butter)
        p.rect(13, 54, 1, 5, maroon)
      },
      !!i,
    )
  awning(p, false, n)
  emblem(p, false, n)
  counter(p, false)
  for (const [x, y] of [
    [43, 63],
    [49, 62],
    [55, 63],
    [62, 62],
  ]) {
    p.line(x - 2, y + 7, x + 3, y - 9, bronze)
    for (const [j, c] of [mint, light, rose].entries()) {
      p.oval(x + j, y - 4 * j, 3, 3, wine)
      p.oval(x + j, y - 4 * j, 2, 2, c)
      p.rect(x + j - 1, y - 1 - j * 4, 2, 1, white)
    }
  }
  box(p, 39, 64, 26, 7, ink, bronze)
  p.rect(40, 65, 24, 1, peach)
  p.rect(42, 67, 20, 1, apricot)
  for (let j = 0; j < 3; j++) {
    const x = 68 + j * 2,
      y = 69 - j * 5
    box(p, x, y - 5, 22 - j * 2, 6, ink, bronze)
    p.rect(x + 1, y - 4, 20 - j * 2, 1, peach)
    p.rect(x + 3, y - 2, 9, 1, apricot)
  }
  for (let j = 0; j < 3; j++) {
    for (let k = 0; k < 9; k++) {
      const a = (n + k + 4 * j) % 8
      p.rect(74 + 6 * j + swing[a], 53 - k, k < 4 ? 2 : 1, 1, k < 4 ? white : butter)
    }
  }
  p.oval(30, 66, 7, 5, ink)
  p.oval(30, 66, 6, 4, maroon)
  p.rect(26, 60, 7, 2, wine)
  p.rect(27, 62, 6, 1, gold)
  p.rect(27, 65, 3, 2, red)
  p.rect(28, 64, 1, 1, light)
}

function ledger(p: Pixel, n: number) {
  frame(p, true)
  // 票根沿窗内一串金属夹子垂下，盖章后向前推出一张。
  for (let x = 39; x < 87; x += 8) {
    const y = 48 + (x % 4)
    box(p, x, 43, 6, 11, wine, peach)
    p.rect(x + 2, y, 2, 4, maroon)
    p.rect(x + 2, 45, 3, 1, light)
  }
  awning(p, true, n)
  emblem(p, true, n)
  counter(p, true)
  box(p, 24, 60, 26, 12, ink, plum)
  for (let j = 0; j < 3; j++) {
    box(p, 26 + j * 8, 61, 7, 10, night, bronze)
    p.rect(27 + j * 8, 62, 5, 1, peach)
    p.rect(28 + j * 8, 65, 2, 2, gold)
  }
  p.rect(29, 58, 18, 2, iris)
  box(p, 55, 56, 23, 14, ink, pool)
  for (let x = 58; x < 76; x += 3) {
    const y = 56 + (x % 4)
    p.rect(x, y - 4, 2, 8, x % 2 ? white : ice)
    p.rect(x, y - 2, 2, 3, x % 2 ? apricot : jade)
  }
  p.rect(56, 61, 21, 7, bay)
  p.rect(56, 61, 21, 1, ice)
  p.rect(59 + (n % 2), 68, 15, 2, night)
  const len = [0, 1, 2, 4, 6, 7, 0, 0][n]
  if (len) {
    p.rect(63, 69, 8, len, ink)
    p.rect(64, 69, 6, len, light)
    if (len > 4) p.rect(65, 71, 4, 1, red)
  }
  disc(p, 89, 65, 6, ink, gold, butter)
  p.rect(86, 58, 7, 4, ink)
  p.rect(87, 57, 5, 4, maroon)
  p.rect(88, 57, 3, 2, red)
  box(p, 80, 67, 18, 4, ink, bronze)
  p.rect(82, 68, 12, 1, gold)
  if (n === 5) p.star(91, 62, 2, white)
}
export function booths() {
  return sheet(
    {
      w: 120,
      h: 96,
      count: 16,
      columns: 4,
      paint: (p, i) => (i < 8 ? sweetShop(p, i) : ledger(p, i - 8)),
    },
    { idle: [octave, 6], ticket: [octave.map((n) => n + 8), 6] },
  )
}
