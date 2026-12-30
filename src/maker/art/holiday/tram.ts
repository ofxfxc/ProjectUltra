/** @file 假日线车厢近景。灯、乘客和车轴分层作画，窗外仍能看到分镜中的远楼。 */
import {
  type Pixel,
  sheet,
  tick,
  at,
  disc,
  box,
  tile,
  ink,
  navy,
  dark,
  slate,
  wet,
  pearl,
  forest,
  ocean,
  lake,
  teal,
  mint,
  plum,
  bark,
  brick,
  coral,
  zest,
  peach,
  amber,
  gold,
  lamp,
} from './ink.ts'
import { number } from './lift.ts'
import { body } from './walk.ts'

function wheels(p: Pixel, n: number) {
  for (const x of [63, 129]) {
    box(p, x - 3, 11, 7, 20, ink, slate)
    disc(p, x, 10, 8, ink, navy, wet, slate, navy, ink, pearl)
    for (const i of [0, 2, 4, 6]) {
      const a = ((n + i) * Math.PI) / 4
      p.rect(x + Math.round(Math.sin(a) * 6), 10 + Math.round(Math.cos(a) * 6), 1, 1, pearl)
    }
    box(p, x - 7, 19, 15, 7, ink, dark)
    p.rect(x - 6, 20, 13, 1, wet)
  }
  box(p, 54, 12, 85, 8, ink, navy)
  box(p, 70, 13, 53, 5, plum, dark)
  p.rect(72, 14, 49, 1, wet)
  for (let x = 58; x <= 135; x += 6) p.rect(x, 16, 2, 2, slate)
  for (const flip of [false, true])
    at(
      p,
      96,
      15,
      () => {
        tile(p, navy, ink, [2, 23], [32, 4], [40, 4], [10, 23])
        p.line(8, 22, 35, 5, slate)
        box(p, 12, 2, 6, 14, ink, dark)
        disc(p, 15, 5, 3, ink, slate, pearl, wet)
      },
      flip,
    )
  box(p, 89, 17, 15, 22, ink, slate)
  box(p, 92, 21, 8, 19, navy, wet)
  box(p, 86, 31, 21, 8, ink, bark)
  p.rect(88, 32, 17, 1, zest)
}
function frame(p: Pixel) {
  // 两侧圆角护板及车顶黄铜包边。
  tile(
    p,
    bark,
    ink,
    [18, 55],
    [34, 39],
    [158, 39],
    [174, 55],
    [174, 113],
    [159, 127],
    [33, 127],
    [18, 113],
  )
  box(p, 32, 37, 129, 11, ink, brick)
  p.rect(34, 38, 125, 1, lamp)
  for (let u = 38; u < 156; u += 7) p.rect(u, 40, 4, 3, bark)
  tile(
    p,
    coral,
    plum,
    [23, 56],
    [31, 45],
    [162, 45],
    [170, 56],
    [171, 92],
    [156, 114],
    [37, 114],
    [21, 92],
  )
  p.rect(32, 46, 130, 1, peach)
  box(p, 14, 51, 165, 8, ink, bark)
  p.rect(15, 52, 163, 2, peach)
  p.rect(15, 54, 163, 1, zest)
  for (const x of [27, 62, 97, 132]) {
    box(p, x, 60, 33, 38, ink, navy)
    p.rect(x + 2, 62, 29, 34, ocean)
    p.rect(x + 2, 64, 29, 24, lake)
    p.c.clearRect(x + 2, 67, 29, 19)
    p.rect(x + 2, 62, 29, 2, amber)
    p.rect(x + 2, 64, 29, 1, gold)
    p.rect(x + 2, 84, 29, 2, forest)
    for (const v of [0, 1]) {
      p.rect(x + 9 + v * 14, 65, 1, 7, navy)
      box(p, x + 7 + v * 14, 71, 5, 4, navy, amber)
    }
  }
  for (const x of [21, 167]) {
    box(p, x - 2, 62, 8, 22, ink, bark)
    p.rect(x, 64, 4, 16, brick)
    p.rect(x, 66, 2, 12, zest)
  }
  for (const x of [36, 138]) {
    box(p, x, 123, 19, 11, ink, navy)
    box(p, x - 3, 127, 25, 6, ink, dark)
    p.rect(x - 1, 129, 21, 1, slate)
  }
}
function side(p: Pixel, i: number) {
  const bulb = i > 2 && i < 7 ? lamp : gold
  box(p, 14, 92, 165, 10, ink, coral)
  p.rect(15, 93, 163, 1, lamp)
  p.rect(15, 97, 163, 2, amber)
  box(p, 18, 100, 157, 15, ink, brick)
  p.rect(19, 102, 155, 1, coral)
  for (const x of [22, 49, 118, 145]) {
    box(p, x, 104, 26, 8, bark, brick)
    for (let k = 0; k < 5; k++) p.rect(x + 3 + k * 4, 106, 3, 4, bark)
    p.rect(x + 2, 105, 22, 1, coral)
    for (const k of [2, 22]) p.rect(x + k, 107, 1, 2, peach)
  }
  for (const x of [22, 170]) {
    disc(p, x, 96, 5, ink, plum, amber, zest, bulb, bulb)
    p.rect(x, 95, 1, 1, lamp)
  }
  box(p, 29, 115, 135, 7, ink, plum)
  p.rect(31, 116, 131, 1, zest)
  for (let x = 40; x < 156; x += 12) p.rect(x, 119, 5, 2, brick)
  for (const x of [39, 153]) box(p, x - 4, 122, 9, 4, ink, amber)
  // 两级铆边的假日线标志。
  for (const x of [73, 104]) {
    box(p, x, 105, 16, 4, plum, amber)
    p.rect(x + 2, 111, 12, 2, peach)
  }
  disc(p, 96, 105, 17, ink, plum, amber, gold, bark, plum, navy)
  number(p, 1, 89, 100, lamp)
  number(p, 3, 97, 100, lamp)
  p.rect(91, 112, 11, 1, teal)
  p.star(96, 95, 1, mint)
}
/** @brief 车窗里的浅色剪影。眼睛比原来的晚一帧闭上。 */
function reflection(p: Pixel, i: number) {
  const tint = '#25527b'
  const hair = '#3276a0'
  at(p, 148, i === 4 ? 69 : 68, () => {
    p.oval(0, 9, 10, 8, tint)
    p.oval(0, 6, 9, 6, hair)
    p.rect(-12, 6, 24, 4, tint)
    p.rect(-9, 4, 18, 4, hair)
    p.rect(-2, -1, 2, 4, hair)
    p.rect(0, -2, 2, 2, tint)
    p.rect(-6, 13, 13, 6, tint)
    p.rect(-9, 14, 14, 2, lake)
    p.rect(-8, 14, 9, 1, teal)
    p.rect(8, 4, 2, 2, lake)
    for (const x of [-5, 3]) p.rect(x, 8, 2, i === 7 ? 1 : 3, pearl)
    p.line(-12, 13, -4, 5, wet)
    p.line(3, 14, 9, 8, wet)
    p.rect(5, 4, 1, 1, pearl)
  })
}

function wave(p: Pixel, i: number) {
  const x = 101 + [1, 0, -1, -1, 0, 1, 2, 2][i],
    y = i === 0 ? 75 : 71
  tile(p, navy, ink, [107, 82], [108, 78], [x + 1, y + 3], [x - 1, y + 5], [103, 82])
  p.line(106, 78, x + 1, y + 2, slate)
  disc(p, x, y + 1, 4, ink, navy, dark)
  p.rect(x - 2, y - 3, 2, 4, ink)
  p.rect(x + 1, y - 3, 2, 4, ink)
  p.rect(x - 1, y - 2, 1, 3, wet)
  p.rect(x + 2, y - 2, 1, 3, slate)
  p.rect(x - 1, y + 3, 3, 2, amber)
}
function car(p: Pixel, n: number) {
  const i = n % 8
  wheels(p, i)
  frame(p)
  for (const [x, r] of [
    [43, 1],
    [148, -1],
  ]) {
    p.rect(x - 10, 87, 20, 2, teal)
    for (const u of [0, 1]) {
      const a = x - 4 + u * 3
      p.line(a - 2, 70, a - 6 * r, 78, pearl)
      p.line(a + 6, 70, a + 2 * r, 78, pearl)
    }
  }
  const still = [0, 0, 1, 2, 1, 0, 3, 0]
  const pair = n >= 8 && n < 16
  if (pair) {
    at(p, 58, 58, () => body(p, false, 0, still[(i + 5) % 8]))
    reflection(p, i)
  }
  const turn = pair && i >= 4
  at(p, turn ? 133 : 93, 58, () => body(p, true, turn ? 2 : 0, still[i]), turn)
  if (n >= 16) wave(p, i)
  for (const x of [29, 64, 99, 134]) {
    p.rect(x, 87, 29, 5, ocean)
    p.rect(x, 87, 29, 1, mint)
    p.rect(x, 89, 29, 1, lake)
    p.line(x + 1, 82, x + 1, 86, wet)
    p.line(x + 27, 84, x + 25, 86, pearl)
    p.line(x + 25, 85, x + 24, 86, wet)
  }
  side(p, i)
}
export const tram = () =>
  sheet(
    { w: 192, h: 136, count: 24, columns: 4, paint: car },
    { idle: [tick, 5], wave: [tick.map((i) => i + 16), 6], together: [tick.map((i) => i + 8), 5] },
  )
