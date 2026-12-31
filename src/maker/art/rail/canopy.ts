/** @file 下行站台的铸铁雨篷。站牌、钟面和玻璃信号也复用在车厢和终点。 */
import {
  type Pixel,
  at,
  box,
  number,
  disc,
  crest,
  sheet,
  ink,
  tar,
  navy,
  indigo,
  steel,
  mauve,
  bay,
  pine,
  reef,
  blue,
  ice,
  mint,
  teal,
  amber,
  glow,
  cream,
  gold,
  rust,
  white,
  red,
} from './ink.ts'

/** @brief 用实际分钟数决定两根指针的位置。小尺寸省去数字，靠十二个刻度读时。 */
export function clock(p: Pixel, x: number, y: number, r: number, minute: number, late = false) {
  const edge = late ? reef : rust,
    trim = late ? mint : gold,
    paper = late ? ice : cream
  disc(p, x, y, r, ink, bay, edge, trim, tar, paper)
  const pos = (a: number, d: number) =>
    [
      x + Math.round(Math.sin(Math.PI * 2 * a) * d),
      y - Math.round(Math.cos(Math.PI * 2 * a) * d),
    ] as const
  for (let i = 0; i < 12; i++) {
    const d = r - 7
    const [u, v] = pos(i / 12, d)
    p.line(u, v, ...pos(i / 12, d - Number(i % 3 === 0)), i % 3 === 0 ? ink : edge)
  }
  p.line(x, y, ...pos(minute / 720, r - 10), ink)
  p.line(x, y, ...pos(minute / 60, r - 7), ink)
  disc(p, x, y, 2, navy, red, ink)
}
export function stationSign(p: Pixel, x: number, y: number, late: boolean) {
  at(p, x, y, () => {
    for (const dx of [3, 34]) {
      p.rect(dx, -10, 2, 12, ink)
      p.rect(dx, -7, 1, 7, indigo)
    }
    box(p, 0, 0, 40, 20, ink, bay)
    box(p, 1, 1, 38, 18, late ? reef : rust, navy)
    box(p, 3, 3, 34, 14, steel, tar)
    number(p, 6, 5, late ? '09' : '08', late ? mint : glow, 2)
    p.rect(22, 5, 1, 10, steel)
    crest(p, 29, 9, late ? ice : cream, late ? mint : gold)
    for (const u of [2, 36]) for (const v of [2, 16]) p.rect(u, v, 1, 1, late ? mint : gold)
  })
}
function lamp(p: Pixel, x: number, y: number, late: boolean) {
  p.rect(x - 1, 4, 3, y, ink)
  const a = late ? mint : gold
  disc(p, x, y, 6, ink, late ? pine : rust, a, white)
  p.rect(x - 5, y - 5, 11, 2, ink)
  p.rect(x - 4, y - 5, 9, 1, steel)
  p.rect(x - 6, y - 2, 13, 1, tar)
  p.rect(x - 3, y + 4, 7, 2, ink)
  p.rect(x, y + 6, 1, 2, a)
}
function beam(p: Pixel, x: number, late: boolean) {
  at(p, x, 0, () => {
    const shine = late ? reef : rust
    p.rect(-4, 7, 9, 109, ink)
    p.rect(-3, 12, 7, 99, navy)
    p.rect(1, 10, 2, 98, steel)
    p.rect(2, 16, 1, 88, late ? blue : mauve)
    p.rect(-1, 21, 1, 79, tar)
    for (const y of [22, 44, 85]) {
      box(p, -5, y, 11, 5, ink, steel)
      p.rect(-4, y + 1, 9, 1, shine)
      p.rect(-2, y + 1, 4, 1, late ? teal : amber)
      p.rect(-1, y + 3, 1, 1, navy)
    }
    for (const [y, r] of [
      [88, 5],
      [104, 6],
      [109, 7],
      [113, 8],
    ]) {
      box(p, -r, y, r * 2 + 1, 119 - y, ink, navy)
      p.rect(-r + 1, y + 1, 2 * r - 1, 1, steel)
      p.rect(r - 2, y + 1, 1, 117 - y, shine)
    }
  })
}
/** @brief 拱肩用二次曲线采样成单像素高光，不依赖浏览器绘图库。 */
function arch(p: Pixel, x: number, flip: boolean, late: boolean) {
  at(
    p,
    x,
    10,
    () => {
      for (let u = 3; u < 55; u++) {
        const v = Math.round(35 * ((55 - u) / 52) ** 2)
        p.rect(u, v - 3, 1, 5, ink)
        p.rect(u, v - 1, 1, 1, steel)
        p.rect(u, v + 1, 1, 1, late ? pine : rust)
        if (u % 6 === 0 && v >= 5) p.rect(u, -1, 1, v - 1, ink)
      }
      disc(p, 15, 10, 7, ink, steel, tar)
      disc(p, 15, 10, 3, ink, late ? reef : rust, late ? mint : gold)
      p.line(5, 18, 21, 2, ink)
      p.line(6, 17, 19, 4, steel)
    },
    flip,
  )
}
export function canopy(p: Pixel, late: boolean) {
  for (const x of [10, 143, 360]) {
    if (x > 10) arch(p, x, true, late)
    if (x < 350) arch(p, x, false, late)
    beam(p, x, late)
  }
  p.rect(0, 0, 384, 11, ink)
  p.rect(0, 0, 384, 1, steel)
  p.rect(0, 8, 384, 1, late ? pine : indigo)
  p.rect(0, 6, 384, 1, navy)
  for (let x = 0; x < 384; x += 12) {
    p.line(x, 0, x + 5, 6, steel)
    p.line(x + 5, 6, x + 11, 0, navy)
    p.rect(x + 5, 4, 2, 1, indigo)
    p.rect(x + 1, 9, 1, 1, late ? teal : amber)
  }
  for (const [x, y] of [
    [40, 22],
    [83, 20],
    [251, 21],
    [332, 27],
  ])
    lamp(p, x, y, late)
  stationSign(p, 158, 18, late)
  clock(p, 143, 29, 16, late ? 122 : 717, late)
  p.rect(141, 43, 5, 5, ink)
  p.rect(142, 44, 3, 3, late ? teal : amber)
  p.rect(143, 44, 1, 2, cream)
}
export const roof = () =>
  sheet(
    { w: 384, h: 120, count: 2, paint: (p, i) => canopy(p, !!i) },
    { idle: [[0], 1], terminus: [[1], 1] },
  )
