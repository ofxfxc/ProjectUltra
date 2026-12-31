/** @file 暮燕号尾厢。车外完全镂空，三层移动远景可在换镜头后继续运行。 */
import {
  type Pixel,
  at,
  box,
  facet,
  tile,
  sheet,
  disc,
  crest,
  ink,
  tar,
  navy,
  steel,
  bay,
  pine,
  reef,
  teal,
  sky,
  plum,
  wine,
  brick,
  red,
  brown,
  rust,
  amber,
  gold,
  glow,
  cream,
  white,
} from './ink.ts'
import { stationSign } from './canopy.ts'

function casework(p: Pixel, x: number, y: number, w: number, light: boolean) {
  const edge = light ? gold : reef,
    fill = light ? brown : bay
  box(p, x + 6, y - 3, 9, 5, ink, edge)
  box(p, x, y, w, 17, ink, fill)
  p.rect(x + 1, y + 1, w - 2, 2, light ? rust : pine)
  p.rect(x + 1, y + 6, w - 2, 1, ink)
  for (const u of [x + 3, x + w - 6]) {
    p.rect(u, y + 1, 3, 15, ink)
    p.rect(u + 1, y + 1, 1, 15, edge)
    box(p, u, y + 6, 3, 4, edge, ink)
  }
}
function seat(p: Pixel, x: number) {
  box(p, x + 3, 81, 70, 31, ink, plum)
  box(p, x + 5, 79, 66, 26, ink, wine)
  p.rect(x + 6, 80, 64, 2, red)
  p.rect(x + 6, 82, 64, 1, brick)
  p.rect(x + 8, 85, 60, 2, brick)
  for (const i of [x + 13, x + 46]) {
    box(p, i, 78, 17, 9, rust, glow)
    p.rect(i + 1, 79, 15, 2, cream)
    p.rect(i + 2, 83, 13, 1, gold)
    p.rect(i + 2, 89, 13, 1, plum)
  }
  p.rect(x + 36, 82, 2, 19, plum)
  for (let i = 0; i < 8; i++) p.rect(x + 11 + i * 8, 94, 2, 2, brown)
  box(p, x + 1, 99, 74, 10, ink, brick)
  p.rect(x + 3, 100, 70, 2, red)
  p.rect(x + 6, 101, 27, 1, amber)
  p.rect(x + 3, 107, 70, 1, wine)
  box(p, x + 3, 108, 70, 9, ink, bay)
  p.rect(x + 5, 109, 66, 1, steel)
  for (const a of [x + 6, x + 59]) box(p, a, 111, 11, 4, navy, tar)
  for (const a of [x, x + 70]) {
    box(p, a, 93, 6, 23, ink, navy)
    box(p, a - 1, 92, 8, 5, ink, rust)
    p.rect(a, 93, 6, 1, gold)
  }
}
function curtain(p: Pixel, x: number, flip: boolean) {
  at(
    p,
    x,
    0,
    () => {
      tile(p, wine, ink, [0, 26], [23, 26], [22, 34], [17, 49], [12, 58], [16, 76], [11, 80], [0, 80])
      facet(p, brick, [2, 29], [18, 29], [11, 55], [4, 59])
      p.line(7, 27, 6, 52, red)
      p.line(16, 28, 10, 54, wine)
      p.line(18, 31, 13, 50, red)
      p.line(7, 58, 9, 77, brick)
      box(p, 1, 53, 13, 5, ink, rust)
      p.rect(2, 54, 11, 1, gold)
      p.rect(10, 56, 2, 6, gold)
      p.rect(9, 62, 4, 3, amber)
      p.rect(10, 63, 1, 3, glow)
    },
    flip,
  )
}
function lamp(p: Pixel, x: number) {
  box(p, x - 8, 33, 17, 40, ink, plum)
  box(p, x - 6, 35, 13, 36, rust, wine)
  box(p, x - 4, 36, 9, 23, ink, amber)
  p.rect(x - 3, 38, 7, 16, glow)
  p.rect(x - 2, 39, 5, 14, cream)
  p.rect(x - 1, 41, 3, 7, white)
  for (const y of [35, 55, 58]) box(p, x - 5, y, 11, 3, tar, gold)
  disc(p, x, 64, 3, ink, rust, amber, glow)
}
function windowBay(p: Pixel, x: number) {
  box(p, x, 18, 149, 79, ink, navy)
  box(p, x + 2, 20, 145, 74, pine, tar)
  box(p, x + 5, 23, 139, 61, rust, ink)
  for (let i = 0; i < 3; i++) {
    const a = x + 8 + 45 * i
    box(p, a - 1, 27, 45, 55, bay, reef)
    p.c.clearRect(a, 29, 43, 50)
    p.rect(a, 33, 43, 1, navy)
    p.rect(a, 34, 43, 1, sky)
    p.rect(a, 29, 43, 1, pine)
    p.rect(a, 78, 43, 1, amber)
    p.rect(a - 2, 29, 1, 51, ink)
  }
  curtain(p, x + 5, false)
  curtain(p, x + 143, true)
  box(p, x, 81, 149, 5, ink, bay)
  p.rect(x + 1, 82, 147, 1, amber)
  p.rect(x + 1, 83, 147, 1, rust)
  p.rect(x + 4, 86, 141, 1, steel)
}
/** @brief 竖框和行李架固定于同一面墙；窄视角时也不会与车窗错位。 */
export function carriage(p: Pixel, late: boolean) {
  p.rect(0, 0, 384, 119, ink)
  box(p, 7, 0, 370, 116, navy, bay)
  for (let i = 0; i < 15; i++) {
    p.rect(i * 24 + 12, 5, 2, 101, navy)
    p.rect(i * 24 + 14, 5, 1, 99, pine)
  }
  p.rect(7, 90, 370, 19, navy)
  p.rect(10, 91, 364, 1, amber)
  p.rect(10, 93, 364, 1, steel)
  for (const x of [15, 220]) windowBay(p, x)
  for (const x of [26, 277]) seat(p, x)
  for (const x of [11, 166, 217, 373]) lamp(p, x)
  box(p, 169, 15, 46, 104, ink, pine)
  box(p, 171, 19, 42, 96, rust, bay)
  box(p, 173, 23, 38, 90, navy, plum)
  box(p, 175, 34, 34, 78, ink, brown)
  box(p, 177, 36, 30, 73, rust, wine)
  box(p, 178, 38, 28, 40, ink, navy)
  box(p, 180, 40, 24, 36, rust, late ? sky : gold)
  p.rect(181, 41, 22, 5, brown)
  p.rect(181, 50, 22, 17, late ? teal : cream)
  p.rect(184, 43, 3, 30, white)
  p.rect(188, 43, 1, 30, glow)
  p.rect(201, 42, 1, 32, white)
  box(p, 179, 87, 26, 19, rust, plum)
  crest(p, 192, 97)
  box(p, 198, 81, 8, 3, ink, amber)
  p.rect(171, 115, 42, 1, gold)
  p.rect(162, 117, 61, 2, navy)
  casework(p, 31, 4, 29, true)
  casework(p, 67, 6, 25, false)
  casework(p, 108, 7, 31, false)
  casework(p, 287, 4, 26, false)
  casework(p, 314, 7, 23, true)
  for (const x of [11, 219]) {
    p.rect(x, 20, 154, 7, ink)
    p.rect(x, 20, 154, 1, amber)
    p.rect(x, 24, 154, 2, steel)
    p.rect(x, 10, 154, 2, navy)
    p.rect(x, 11, 154, 1, rust)
    for (let i = 0; i < 10; i++) p.rect(x + 2 + i * 16, 11, 2, 10, navy)
  }
  stationSign(p, 172, 13, late)
}
export const lounge = () =>
  sheet(
    { w: 384, h: 120, count: 2, paint: (p, i) => carriage(p, !!i) },
    { idle: [[0], 1], night: [[1], 1] },
  )
