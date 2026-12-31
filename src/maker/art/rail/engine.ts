/** @file 暮燕号。车轮、踏步和上半部的羽翼涂装彼此错开，车门开关不改变站台上的落脚点。 */
import {
  type Pixel,
  tile,
  facet,
  sheet,
  disc,
  box,
  crest,
  number,
  ink,
  tar,
  navy,
  steel,
  blue,
  indigo,
  mauve,
  lilac,
  wine,
  brick,
  red,
  flare,
  rust,
  amber,
  gold,
  glow,
  white,
  cream,
  bay,
  pine,
  reef,
  ice,
  sky,
} from './ink.ts'

function wheel(p: Pixel, x: number, r: number) {
  const y = 81 - r
  disc(p, x, y, r, ink, mauve, steel, ink, tar)
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5
    p.line(x, y, x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3), steel)
  }
  disc(p, x, y, 4, ink, indigo, mauve, tar, gold)
}
function frame(p: Pixel, x: number, y: number, w: number, h: number) {
  box(p, x, y, w, h, ink, rust)
  box(p, x + 1, y + 1, w - 2, h - 3, glow, amber)
  p.rect(x + 2, y + 4, w - 4, h - 9, gold)
  p.rect(x + 2, y + 6, w - 4, h - 12, glow)
  p.rect(x + 3, y + 3, 2, h - 8, cream)
  p.rect(x + 2, y + 1, w - 4, 1, flare)
  p.rect(x + 3, y + 2, w - 6, 1, cream)
  p.rect(x + 2, y + h - 4, w - 4, 2, amber)
  p.rect(x, y + h, w, 1, cream)
}
/** @brief 小窗里的乘客只有背影，车厢内才看得到面孔。 */
function passenger(p: Pixel, x: number, hat: boolean) {
  p.oval(x, 40, 4, 4, wine)
  p.oval(x, 45, 6, 4, wine)
  if (hat) {
    p.rect(x - 6, 38, 12, 1, tar)
    p.rect(x - 3, 35, 6, 3, tar)
    p.rect(x - 1, 41, 4, 3, tar)
  } else {
    p.oval(x - 2, 36, 2, 2, wine)
    p.rect(x + 4, 39, 1, 4, wine)
  }
  p.rect(x - 4, 42, 1, 3, tar)
}
function coach(p: Pixel, open: boolean) {
  p.rect(0, 20, 146, 48, ink)
  p.rect(0, 22, 143, 37, wine)
  p.rect(0, 27, 141, 31, brick)
  p.rect(0, 27, 140, 20, red)
  p.rect(0, 27, 140, 1, flare)
  p.rect(0, 26, 141, 1, gold)
  p.rect(0, 51, 143, 1, gold)
  p.rect(0, 53, 143, 2, glow)
  p.rect(0, 59, 142, 4, navy)
  p.rect(0, 61, 143, 1, steel)
  p.rect(0, 63, 144, 1, tar)
  p.rect(0, 65, 146, 1, rust)
  // 上层挑檐和起伏的检修口。
  for (let i = 0; i < 7; i++) {
    const w = 140 + Math.round(Math.sqrt(i * 6))
    p.rect(0, i + 15, w, 1, [ink, lilac, mauve, steel, indigo, steel, navy][i])
  }
  for (const x of [13, 40, 104, 130]) {
    box(p, x, 12, 12, 5, ink, steel)
    p.rect(x + 1, 13, 10, 1, mauve)
  }
  for (const x of [2, 23, 44, 102, 122]) {
    frame(p, x, 30, 17, 19)
    if (x !== 23) passenger(p, x + 7, x === 2 || x === 122)
    p.rect(x + 1, 48, 15, 1, amber)
    p.rect(x + 1, 33, 15, 1, rust)
    p.rect(x + 7, 31, 1, 17, wine)
    p.rect(x - 1, 57, 2, 1, red)
    p.rect(x + 15, 57, 2, 1, red)
  }
  crest(p, 32, 54, ink, cream)
  for (const x of [8, 106, 129]) {
    p.rect(x, 67, 12, 3, navy)
    p.rect(x, 68, 12, 1, steel)
  }
  box(p, 64, 20, 36, 50, ink, wine)
  box(p, 67, 22, 30, 47, rust, ink)
  if (open) {
    p.rect(69, 24, 26, 39, glow)
    p.rect(70, 25, 24, 22, cream)
    p.rect(70, 25, 1, 32, white)
    box(p, 75, 29, 14, 30, rust, amber)
    box(p, 77, 31, 10, 14, brick, white)
    p.rect(76, 47, 12, 1, red)
    p.rect(72, 24, 19, 1, white)
    p.rect(91, 24, 1, 35, amber)
    p.rect(73, 45, 1, 12, rust)
    for (let i = 0; i < 5; i++) {
      p.rect(69 - i, 58 + i * 4, 26 + 2 * i, 4, i > 2 ? tar : wine)
      p.rect(69 - i, 58 + i * 4, 26 + 2 * i, 1, i > 2 ? amber : cream)
    }
  } else {
    for (const x of [69, 82]) {
      p.rect(x, 24, 12, 39, brick)
      frame(p, x + 1, 30, 10, 14)
      p.rect(x + 1, 48, 10, 5, wine)
    }
    crest(p, 81, 53)
  }
  for (const x of [65, 97]) {
    p.rect(x, 26, 1, 39, red)
    p.rect(x, 45, 1, 15, glow)
  }
  box(p, 72, 16, 20, 8, ink, navy)
  number(p, 78, 17, open ? '08' : '09', gold)
}
/** @brief 机头的轮廓完全由有限个顶点组成，蒸汽画在独立的循环里。 */
function boiler(p: Pixel) {
  tile(p, navy, ink, [148, 20], [156, 16], [180, 16], [184, 19], [184, 66], [148, 66])
  p.rect(151, 19, 31, 1, mauve)
  p.rect(153, 22, 26, 3, steel)
  frame(p, 154, 28, 21, 18)
  passenger(p, 162, true)
  p.rect(165, 29, 1, 15, rust)
  box(p, 146, 15, 41, 5, ink, steel)
  p.rect(149, 16, 36, 1, lilac)
  p.rect(147, 19, 39, 1, amber)
  p.rect(148, 23, 2, 33, steel)
  p.rect(151, 26, 1, 25, indigo)
  box(p, 151, 50, 22, 10, ink, rust)
  box(p, 152, 51, 20, 8, gold, wine)
  number(p, 154, 53, '0721', cream)
  // 铃铛和双层烟囱。
  p.oval(201, 29, 7, 8, ink)
  p.oval(201, 29, 6, 7, steel)
  p.rect(203, 22, 2, 8, mauve)
  box(p, 193, 27, 17, 5, ink, navy)
  tile(p, navy, ink, [218, 12], [235, 12], [231, 22], [231, 35], [221, 35], [221, 22])
  p.rect(228, 13, 2, 19, blue)
  box(p, 216, 10, 21, 5, ink, steel)
  p.rect(218, 11, 17, 1, gold)
  box(p, 220, 20, 13, 5, ink, brick)
  p.rect(221, 21, 11, 1, amber)
  tile(
    p,
    bay,
    ink,
    [177, 30],
    [183, 28],
    [230, 28],
    [242, 32],
    [253, 39],
    [264, 52],
    [268, 66],
    [177, 66],
  )
  facet(p, pine, [179, 31], [233, 31], [245, 36], [250, 40], [180, 40])
  facet(p, reef, [183, 32], [232, 32], [238, 34], [183, 34])
  p.rect(181, 30, 51, 1, sky)
  p.rect(187, 33, 16, 1, ice)
  p.rect(215, 33, 5, 1, sky)
  facet(p, navy, [181, 48], [253, 47], [264, 55], [266, 64], [181, 64])
  for (const x of [181, 210, 228]) {
    p.rect(x, 28, 4, 32, navy)
    p.rect(x + 1, 30, 1, 13, reef)
    p.rect(x + 2, 30, 1, 3, sky)
    p.rect(x, 28, 4, 1, mauve)
    p.rect(x + 2, 41, 1, 1, gold)
  }
  // 燕尾饰条与挡雪板。
  for (let i = 0; i < 3; i++) {
    const y = 40 + i * 6,
      a = 183 + i * 11
    facet(p, ink, [a - 1, y], [237, y + 6], [246, 60], [a + 12, y + 6])
    facet(p, i === 1 ? amber : glow, [a, y], [236, y + 6], [242, 59], [a + 14, y + 5])
    facet(p, bay, [a + 7, y + 2], [229, y + 8], [233, 59], [a + 17, y + 6])
  }
  tile(p, red, ink, [237, 53], [262, 49], [266, 57], [242, 61])
  tile(p, brick, ink, [243, 62], [264, 61], [274, 80], [248, 80])
  p.line(247, 64, 266, 64, gold)
  for (let i = 0; i < 4; i++) p.line(248 + i * 4, 67, 252 + i * 5, 79, wine)
  disc(p, 244, 48, 12, ink, navy, steel, gold, rust, ink, bay)
  crest(p, 244, 47)
  disc(p, 261, 46, 6, ink, brick, amber, glow, white)
  p.star(263, 46, 3, cream)
  p.rect(144, 61, 100, 4, ink)
  p.rect(144, 62, 96, 1, amber)
  for (const x of [176, 204, 232]) wheel(p, x, 13)
  tile(p, indigo, ink, [171, 68], [176, 65], [235, 65], [238, 70], [236, 72], [174, 72])
  p.rect(176, 66, 59, 1, mauve)
  for (const x of [176, 204, 232]) disc(p, x, 68, 3, ink, rust, glow, tar)
}
export function train(p: Pixel, open: boolean) {
  p.rect(0, 48, 160, 10, tar)
  p.rect(0, 67, 245, 4, ink)
  for (const x of [13, 32, 117, 136, 151]) wheel(p, x, 9)
  coach(p, open)
  boiler(p)
}
export const swallow = () =>
  sheet({ w: 276, h: 82, count: 2, paint: (p, i) => train(p, !i) }, { idle: [[0], 1], depart: [[1], 1] })

export function steam(p: Pixel, tick: number) {
  for (let i = 12; i >= 0; i--) {
    const a = (i + tick / 8) % 13
    const x = 110 - 7.8 * a,
      y = 42 - Math.round(8 * Math.sqrt(a)) + Math.round(2 * Math.sin(a * 2))
    const r = 4 + Math.round(Math.sin(a * 0.85) * 2 + a * 0.4)
    const tone = a > 8 ? lilac : a > 4 ? sky : ice
    p.oval(x, y, r, Math.max(2, r - 2), tone)
    p.oval(x + 2, y - 2, r - 2, Math.max(1, r - 3), a > 5 ? sky : white)
  }
}
export const vapor = () =>
  sheet({ w: 120, h: 48, count: 8, paint: steam }, { idle: [[0, 1, 2, 3, 4, 5, 6, 7], 10] })
