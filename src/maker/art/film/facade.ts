/** @file 午夜电车站外。水面的灯影与招牌分别循环，楼窗和星空不跟着闪动。 */
import {
  type Pixel,
  scene,
  random,
  disc,
  local,
  ink,
  coal,
  plum,
  port,
  navy,
  denim,
  fog,
  ice,
  blush,
  tango,
  pool,
  aqua,
  mauve,
  tomato,
  wine,
  brown,
  gold,
  butter,
  chalk,
  facet,
} from './light.ts'
import { marquee } from './marquee.ts'

function quay(p: Pixel, n: number) {
  const roll = random(2904)
  p.rect(0, 0, 384, 108, navy)
  for (const [y, color] of [
    [16, denim],
    [32, '#424474'],
    [44, '#545083'],
    [55, mauve],
    [61, blush],
  ] as const)
    p.rect(0, y, 384, 70 - y, color)
  disc(p, 45, 24, 16, denim, fog, butter, butter, chalk)
  disc(p, 39, 20, 12, denim)
  for (let i = 0; i < 55; i++) {
    const x = 3 + Math.floor(roll() * 376),
      y = 3 + Math.floor(roll() * 49)
    if (x < 62 && x > 28) continue
    if (i % 8) p.rect(x, y, 1, 1, ice)
    else p.star(x, y, (i + n) % 8 < 2 ? 2 : 1, butter)
  }
  for (let i = 0; i < 34; i++)
    p.rect(~~(roll() * 339), 36 + ~~(roll() * 23), ~~(roll() * 36) + 3, 1, i % 2 ? mauve : fog)
  for (let x = 0; x < 370; ) {
    const w = 5 + ~~(roll() * 10),
      h = 6 + ~~(roll() * 30)
    p.rect(x, 74 - h, w, h, navy)
    if (x > 1 && x % 3 === 1) {
      p.line(x + 3, 75 - h, x + 3, 65 - h, navy)
      p.rect(x + 3, 64 - h, 1, 1, tomato)
    }
    for (let u = 2; u < w - 2; u += 3)
      for (let v = 4; v < h; v += 4) {
        if (roll() > 0.68) p.rect(x + u, 74 - h + v, 2, 2, roll() > 0.5 ? gold : fog)
      }
    x += w + 1
  }
  p.rect(0, 71, 384, 37, coal)
  p.rect(0, 75, 384, 33, denim)
  for (const x of [12, 34, 43, 61, 69, 314, 323, 348, 357, 372]) {
    p.rect(x - 1, 72, 3, 2, gold)
    p.rect(x, 72, 1, 1, chalk)
    for (let j = 0; j < 10; j++) {
      const v = j * 2 + 76
      const r = Math.round(Math.sin(((x + n + j) * Math.PI) / 4) * 2)
      p.rect(x - 1 + r, v, 2 + (j % 3), 1, j < 4 ? gold : j < 6 ? brown : navy)
    }
  }
  for (let j = 0; j < 132; j++) {
    const x = ~~(roll() * 369),
      y = 76 + ~~(roll() * 23)
    p.rect(x + ((n + j) % 4), y, 1 + ~~(roll() * 10), 1, j % 5 ? navy : fog)
  }
  for (let x = 0; x < 384; x += 14) {
    p.rect(x, 88, 2, 15, ink)
    p.rect(x, 88, 2, 1, fog)
  }
  p.rect(0, 89, 384, 2, ink)
  p.rect(0, 94, 384, 1, navy)
  p.rect(0, 101, 384, 7, ink)
  p.rect(0, 101, 384, 1, denim)
}

/** @brief 同一海报框内保留亮部的重复色块，玻璃反射在海报前面。 */
function poster(p: Pixel, tint: boolean) {
  p.rect(0, 0, 20, 28, ink)
  p.rect(1, 1, 18, 25, tint ? pool : brown)
  p.rect(2, 2, 16, 23, coal)
  p.rect(3, 3, 14, 16, tint ? navy : port)
  disc(p, 10, 10, 6, tint ? pool : tango, tint ? aqua : gold)
  facet(p, ink, [3, 13], [11, 8], [17, 16], [17, 19], [3, 19])
  p.rect(4, 20, 12, 2, tint ? ice : blush)
  p.rect(4, 23, 9, 1, tint ? pool : brown)
  p.line(2, 14, 12, 2, tint ? fog : tomato)
}
function street(p: Pixel, n: number, mirror: boolean) {
  local(p, 192, 0, mirror, () => {
    for (let i = 0; i < 4; i++) {
      p.rect(70 + i * 6, 15 + i * 5, 8, 85 - i * 5, ink)
      p.rect(71 + i * 6, 16 + i * 5, 5, 83 - i * 5, plum)
      p.rect(71 + i * 6, 16 + i * 5, 1, 83 - i * 5, port)
    }
    p.rect(13, 53, 78, 51, ink)
    for (let j = 0; j < 3; j++) {
      const x = 15 + 17 * j
      p.rect(x, 70, 15, 31, port)
      p.rect(x + 1, 71, 13, 25, brown)
      p.rect(x + 2, 72, 11, 23, plum)
      p.rect(x + 2, 73, 11, 2, gold)
      p.rect(x + 2, 75, 11, 2, tango)
      facet(p, wine, [x + 2, 89], [x + 11, 77], [x + 12, 77], [x + 12, 80], [x + 2, 92])
      p.rect(x, 86, 15, 1, ink)
      p.rect(x + 2, 88, 1, 6, gold)
      p.rect(x + 1, 97, 13, 1, wine)
    }
    local(p, 68, 71, false, () => poster(p, mirror))
    p.rect(92, 44, 9, 58, ink)
    p.rect(93, 45, 5, 57, port)
    p.rect(97, 49, 1, 45, tomato)
    for (let j = 0; j < 4; j++) p.rect(92, 77 + j * 4, 9, 1, brown)
    for (let j = 0; j < 4; j++) p.rect(10 + 21 * j, 70, 11, 1, (n + j) % 8 ? gold : tomato)
    p.rect(113, 61, 3, 42, ink)
    p.rect(111, 99, 7, 4, ink)
    p.rect(114, 66, 1, 29, denim)
    p.rect(114, 55, 5, 2, ink)
    p.line(114, 61, 120, 55, ink)
    disc(p, 124, 55, 6, ink, port, gold, butter)
    p.rect(121, 52, 7, 3, chalk)
    p.line(124, 48, 186, 26, coal)
    p.line(186, 21, 124, 48, ink)
  })
}
export function facade() {
  return scene((p, n) => {
    quay(p, n)
    for (const flip of [false, true]) street(p, n, flip)
    p.rect(176, 48, 33, 56, ink)
    p.rect(177, 69, 31, 32, port)
    p.rect(179, 70, 27, 27, tango)
    p.rect(180, 71, 25, 25, wine)
    p.rect(181, 73, 23, 19, ink)
    p.rect(181, 73, 23, 3, gold)
    p.rect(181, 93, 23, 2, butter)
    p.rect(191, 74, 3, 18, port)
    for (const [x, y] of [
      [183, 78],
      [197, 78],
    ]) {
      p.rect(x, y, 5, 12, plum)
      p.rect(x, y, 5, 2, blush)
      p.rect(x, y + 3, 1, 5, blush)
    }
    marquee(p, n)
    for (let i = 0; i < 3; i++) {
      p.rect(96 - i * 5, 101 + i * 2, 193 + i * 10, 2, ink)
      p.rect(96 - i * 5, 101 + i * 2, 193 + i * 10, 1, i === 0 ? brown : port)
      p.rect(176 - i * 3, 101 + i * 2, 33 + i * 6, 1, tango)
    }
  })
}
