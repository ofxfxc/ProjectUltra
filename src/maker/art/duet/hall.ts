/** @file 漂浮剧场。后台的星幕、金绳和帷幔由同一张可替换的横排图集切换。 */
import type { SpriteAsset } from '../../../author/index.ts'
import { strip } from '../strip.ts'
import {
  type Pixel,
  tile,
  facet,
  ink,
  night,
  plum,
  blue,
  deep,
  mint,
  shadow,
  paper,
  white,
  red,
  brass,
  gold,
  lemon,
  soot,
  coal,
  grape,
  fig,
  wine,
  blush,
  lilac,
  lunar,
  copper,
  honey,
} from './palette.ts'

const curtain = '#bd2445',
  dim = '#681842',
  brim = '#380f33'
export const stageCredit = 'Applause for Two · ProjectUltra / MIT'

function backdrop(p: Pixel, n: number, lit: boolean) {
  p.rect(0, 0, 352, 86, soot)
  for (const [depth, color] of [coal, grape, plum, blue].entries()) {
    p.rect(21, 20 + depth * 11, 310, 53 - depth * 11, color)
  }
  p.oval(176, 50, 82, 35, night)
  for (const [i, color] of [ink, deep, blue, night, coal].entries()) {
    p.oval(176, 52, 41 - i * 2, 33 - i * 2, color)
  }
  for (let i = 0; i < 86; i++) {
    const x = 60 + ((i * 61) % 230),
      y = 22 + ((i * i * 7 + i * 17) % 48)
    const size = (i * 3 + n) % 23
    if (size === 0) p.star(x, y, 2, lit ? lemon : lunar)
    else if (size === 1) p.star(x, y, 1, lit ? blush : mint)
    else p.rect(x, y, 1, 1, size % 3 === 0 ? lilac : shadow)
  }
  // 日月仪的刻线，第二幕两束光在中央交叠。
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    const x = 176 + Math.round(29 * Math.cos(a)),
      y = 52 + Math.round(29 * Math.sin(a))
    if (i % 4 === 0) p.star(x, y, 2, lit ? gold : mint)
    else p.rect(x, y, 1, 1, lit ? paper : blue)
  }
  for (const side of [-1, 1]) {
    p.c.save()
    if (side === -1) {
      p.c.translate(352, 0)
      p.c.scale(-1, 1)
    }
    for (let i = 0; i < 10; i++) {
      const x = 46 + i * 14
      p.rect(x, 19, 1, 5 + ((i * 23) % 21), plum)
      p.star(x, 24 + ((i * 23) % 21), (i + n) % 4 === 0 ? 3 : 1, i % 2 ? lilac : gold)
    }
    for (let i = 0; i < 3; i++) {
      const x = 75 + i * 25
      const dx = lit ? 22 : 4
      facet(p, lit ? '#63345e' : '#283762', [x, 27], [x + 4, 27], [x + dx + 26, 72], [x + dx - 13, 72])
      facet(
        p,
        lit ? '#854362' : '#2b4369',
        [x + 1, 29],
        [x + 3, 29],
        [x + dx + 14, 72],
        [x + dx - 3, 72],
      )
    }
    p.c.restore()
  }
  p.oval(176, 52, 19, 19, soot)
  p.oval(176, 52, 18, 18, lit ? gold : brass)
  p.oval(176, 52, 17, 17, coal)
  p.oval(176, 52, 15, 15, lit ? wine : blue)
  p.oval(176, 51, 14, 14, night)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    p.star(
      176 + Math.round(12 * Math.cos(a)),
      52 + Math.round(12 * Math.sin(a)),
      i % 2 ? 1 : 2,
      lit ? gold : lunar,
    )
  }
  p.oval(176, 52, 7, 7, lit ? lemon : lilac)
  p.oval(179, 50, 6, 6, night)
  p.star(179, 51, 4 - (n % 2), lit ? blush : mint)
}

function sideBox(p: Pixel, n: number, on: boolean) {
  // 高低错开的帷幕折线。
  const pull = (on ? 8 : 0) + [0, 1, 2, 1][n]
  tile(p, brim, ink, [15, 5], [91, 5], [80, 21], [62, 37], [47 - pull, 48], [52, 75], [15, 78])
  for (let i = 0; i < 5; i++) {
    const x = 19 + i * 12,
      waist = 25 + i * 4 - Math.floor((pull * i) / 4)
    facet(p, dim, [x, 5], [x + 15, 5], [waist + 4, 48], [27 + i * 5, 73], [22 + i * 4, 74], [waist, 48])
    facet(
      p,
      curtain,
      [x + 3, 5],
      [x + 12, 5],
      [waist + 2, 48],
      [20 + i * 6, 73],
      [17 + i * 5, 73],
      [waist, 48],
    )
    p.line(x + 6, 6, waist, 44, wine)
    if (i > 1) p.line(x + 11, 15, waist + 2, 43, red)
  }
  p.line(89, 9, 67, 31, honey)
  p.line(67, 31, 44 - pull, 47, gold)
  p.line(45 - pull, 48, 51, 74, honey)
  p.rect(21, 45, 24 - pull, 4, brim)
  p.rect(21, 46, 24 - pull, 2, gold)
  p.oval(39 - pull, 47, 4, 3, ink)
  p.oval(39 - pull, 46, 3, 2, lemon)
  p.line(40 - pull, 49, 44 - pull, 57, brass)
  p.rect(42 - pull, 57, 5, 4, brass)
  p.rect(43 - pull, 57, 2, 3, gold)
  // 包厢石柱
  p.rect(4, 6, 22, 70, soot)
  p.rect(6, 11, 18, 57, brass)
  p.rect(7, 12, 16, 55, plum)
  p.rect(9, 16, 12, 53, night)
  for (let i = 0; i < 3; i++) {
    p.rect(10 + i * 4, 17, 2, 51, fig)
    p.rect(10 + i * 4, 17, 1, 51, brass)
  }
  for (const y of [12, 65]) {
    p.rect(4, y, 22, 6, ink)
    p.rect(5, y + 1, 20, 4, copper)
    p.rect(6, y + 1, 18, 2, gold)
    p.rect(7, y + 1, 13, 1, lemon)
  }
  for (let i = 0; i < 3; i++) {
    p.oval(15, 25 + i * 16, 5, 6, ink)
    p.oval(15, 25 + i * 16, 4, 5, brass)
    p.oval(15, 25 + i * 16, 3, 4, on || i === n ? gold : wine)
    p.star(15, 25 + i * 16, 2, on || i === n ? white : blush)
  }
}

function valance(p: Pixel, lit: boolean) {
  p.rect(0, 0, 352, 9, brim)
  for (let i = 0; i < 5; i++) {
    const cx = 42 + 67 * i
    for (let j = -36; j <= 36; j++) {
      const end = 24 - Math.floor((j * j) / 95)
      const x = cx + j
      p.rect(x, 3, 1, end, soot)
      p.rect(x, 4, 1, end - 3, curtain)
      p.rect(x, 7, 1, end - 8, dim)
      p.rect(x, Math.round(end * 0.65), 1, 4, wine)
      p.rect(x, end - 3, 1, 3, curtain)
      p.rect(x, end, 1, 2, brass)
      p.rect(x, end, 1, 1, gold)
      if (j % 6 === 0) p.rect(x, end + 2, 1, 2, lit ? lemon : gold)
    }
    if (i < 4) {
      p.rect(cx + 32, 8, 4, 8, ink)
      p.oval(cx + 34, 13, 4, 5, brass)
      p.star(cx + 34, 13, 3, lemon)
      p.line(cx + 34, 16, cx + 34, 25, gold)
      p.star(cx + 34, 26, 2, lit ? white : blush)
    }
  }
  p.rect(2, 1, 348, 3, brass)
  p.rect(3, 1, 346, 1, gold)
  p.rect(4, 4, 344, 1, soot)
  for (let x = 9; x <= 344; x += 9) p.rect(x, 6, 3, 1, x % 2 ? brass : gold)
  p.oval(176, 12, 18, 10, soot)
  p.oval(176, 12, 17, 9, brass)
  p.oval(176, 12, 15, 8, ink)
  p.oval(176, 12, 13, 6, wine)
  p.star(176, 12, 6, lemon)
  p.star(167, 12, 2, gold)
  p.star(185, 12, 2, gold)
}

function floor(p: Pixel, n: number, lit: boolean) {
  p.rect(0, 73, 352, 13, soot)
  p.rect(2, 74, 348, 9, fig)
  p.rect(4, 74, 344, 4, brass)
  p.rect(3, 73, 346, 1, lemon)
  p.rect(3, 77, 346, 1, ink)
  p.rect(5, 82, 342, 2, copper)
  p.rect(8, 84, 336, 1, gold)
  for (let x = 8; x <= 344; x += 14) {
    const flash = (x / 2 + n) % 4 === 0
    p.oval(x, 77, 4, 4, soot)
    p.oval(x, 77, 3, 3, brass)
    p.oval(x, 76, 2, 2, lit || flash ? lemon : blush)
    p.rect(x - 1, 75, 2, 1, white)
  }
}
let hall: SpriteAsset | undefined
/** @brief 通过物件的外形通道点亮灯带。关闭时仍有四帧慢速呼吸。 */
export function theatre() {
  return (hall ??= strip(
    {
      w: 352,
      h: 86,
      count: 8,
      paint(p, i) {
        const n = i % 4,
          lit = i >= 4
        backdrop(p, n, lit)
        sideBox(p, n, lit)
        p.c.save()
        p.c.translate(352, 0)
        p.c.scale(-1, 1)
        sideBox(p, n, lit)
        p.c.restore()
        valance(p, lit)
        floor(p, n, lit)
      },
    },
    {
      idle: [[0, 1, 2, 3], 3],
      off: [[0, 1, 2, 3], 3],
      on: [[4, 5, 6, 7], 4],
      turnOn: [[1, 5, 2, 7], 10, false],
    },
    stageCredit,
  ))
}
