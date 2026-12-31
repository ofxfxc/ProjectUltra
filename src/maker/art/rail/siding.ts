/** @file 九号站入口和调灯台。旧铁艺、杂草和被遗落的行李箱。 */
import {
  type Pixel,
  sheet,
  box,
  tile,
  random,
  at,
  crest,
  disc,
  ink,
  navy,
  steel,
  indigo,
  mauve,
  blush,
  wine,
  plum,
  brown,
  brick,
  red,
  rust,
  amber,
  gold,
  glow,
  cream,
  white,
  bay,
  pine,
  reef,
  teal,
  mint,
  ice,
  sky,
  blue,
  sw,
  cycle,
} from './ink.ts'

function weeds(p: Pixel, k: number) {
  const r = random(k)
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(r() * 35 - 17)
    const y = -4 - Math.floor(r() * 8)
    const a = x + Math.floor(r() * 8 - 4)
    p.line(x, 0, a, y, ink)
    p.line(x, -1, a, y + 2, i % 2 ? pine : reef)
    p.line(a, y + 3, a + 3, y + 1, bay)
    if (i % 4 === 0) p.rect(a - 1, y, 3, 2, i === 0 ? sky : mauve)
  }
}
/** @brief 站台左侧的返回标。 */
export function siding(p: Pixel, k: number) {
  p.oval(0, -2, 21, 2, ink)
  for (const y of [-14, -8]) box(p, -11, y, 41, 4, ink, bay)
  box(p, -2, -70, 6, 68, ink, pine)
  p.rect(-1, -68, 1, 57, blue)
  for (const y of [-64, -49, -16, -10]) box(p, -3, y, 8, 5, ink, bay)
  box(p, -6, -7, 13, 6, ink, steel)
  box(p, -5, -6, 11, 3, ink, indigo)
  tile(p, bay, ink, [-9, -67], [0, -74], [9, -67], [7, -66], [5, -53], [-5, -53], [-7, -66])
  tile(p, cream, rust, [-6, -65], [6, -65], [4, -55], [-4, -55])
  p.rect(-1, -65, 3, 11, white)
  p.rect(-9, -68, 19, 2, ink)
  p.rect(-7, -69, 15, 1, teal)
  p.rect(-6, -54, 13, 2, ink)
  p.star(-5, -64, 1 + Number(k === 0), glow)
  p.line(4, -50, 15, -41, ink)
  p.line(-4, -50, -15, -41, ink)
  tile(p, pine, ink, [-22, -35], [-13, -44], [19, -44], [19, -26], [-13, -26])
  p.line(-18, -35, -12, -41, cream)
  p.line(-18, -35, -12, -29, cream)
  p.rect(-17, -36, 9, 3, cream)
  p.rect(-11, -42, 29, 1, reef)
  p.rect(-11, -28, 29, 1, teal)
  crest(p, 6, -35, ice, gold)
  at(p, 3, -1, () => weeds(p, 2535))
}
export function bench(p: Pixel) {
  p.oval(0, -2, 32, 2, ink)
  for (const s of [-1, 1]) {
    box(p, s * 19 - 2, -26, 5, 25, ink, pine)
    p.rect(s * 19 - 1, -24, 1, 13, reef)
    box(p, s * 19 - 4, -5, 9, 4, ink, navy)
    box(p, s * 24 - 2, -18, 4, 13, ink, pine)
    p.rect(s * 24 - 2, -17, 3, 2, sky)
  }
  for (const y of [-25, -20, -12, -9]) {
    box(p, -23, y, 47, 5, ink, brown)
    p.rect(-21, y + 1, 43, 1, rust)
    p.rect(-17, y + 2, 7, 1, plum)
    p.rect(8, y + 1, 8, 1, amber)
    for (const x of [-19, 19]) p.rect(x, y + 2, 1, 1, sky)
  }
  // 长椅上留着一把折好的伞
  p.line(-16, -12, 13, -17, ice)
  p.rect(13, -17, 4, 2, amber)
  p.rect(15, -15, 2, 2, gold)
  tile(p, brick, ink, [-17, -12], [9, -20], [11, -11])
  p.line(-13, -12, 6, -18, blush)
  p.line(3, -18, 5, -12, navy)
  p.rect(3, -16, 3, 1, gold)
  at(p, -24, -2, () => weeds(p, 267))
}
export function luggage(p: Pixel) {
  p.oval(0, -3, 31, 3, ink)
  for (const x of [-18, 16]) disc(p, x, -6, 5, ink, steel, bay, reef, ink)
  box(p, -27, -12, 52, 4, ink, steel)
  p.rect(-25, -11, 47, 1, reef)
  p.line(22, -13, 27, -42, ink)
  p.line(23, -13, 28, -42, reef)
  p.line(24, -13, 29, -42, ink)
  box(p, 26, -45, 9, 4, ink, amber)
  const trunk = (x: number, y: number, w: number, h: number, pale: boolean) => {
    box(p, x - 5, y - 3, 11, 5, ink, rust)
    box(p, x - w, y, w * 2 + 1, h, ink, pale ? brown : bay)
    p.rect(x - w + 1, y + 1, 2 * w - 1, 2, pale ? rust : pine)
    p.rect(x - w + 1, y + 4, 2 * w - 1, 1, ink)
    for (const d of [-1, 1]) {
      const u = x + d * (w - 4)
      p.rect(u - 1, y + 1, 3, h - 2, navy)
      box(p, u - 2, y + 3, 5, 5, ink, gold)
      p.rect(u, y + 5, 1, 1, amber)
      p.rect(u, y + 1, 1, 2, mauve)
    }
    p.rect(x - 1, y + 4, 4, 2, gold)
  }
  trunk(-4, -26, 19, 15, true)
  trunk(3, -38, 13, 12, false)
  box(p, -11, -23, 6, 9, plum, cream)
  p.rect(-10, -19, 4, 2, red)
  at(p, 17, -2, () => weeds(p, 467))
}
/** @brief 可工作的指示火花与修复后的常亮玻璃。 */
export function relay(p: Pixel, k: number, lit: boolean) {
  p.oval(0, -2, 17, 2, ink)
  box(p, -11, -7, 23, 6, ink, steel)
  box(p, -7, -22, 15, 19, ink, navy)
  box(p, -6, -19, 13, 11, pine, bay)
  for (let j = 0; j < 3; j++) p.rect(-3, -17 + j * 3, 7, 1, lit ? amber : steel)
  box(p, -12, -25, 25, 9, ink, pine)
  p.rect(-10, -24, 21, 1, sky)
  p.rect(-10, -19, 21, 1, reef)
  const x = lit ? 6 : -6
  tile(p, gold, ink, [-2, -20], [x - 2, -35], [x + 2, -35], [2, -20])
  disc(p, x, -35, 5, ink, lit ? pine : wine, lit ? teal : red)
  p.rect(x - 2, -37, 3, 1, white)
  p.rect(x - 3, -36, 1, 2, glow)
  box(p, -4, -22, 9, 4, ink, lit ? mint : glow)
  if (lit && k === 9) p.star(8, -38, 2, ice)
  if (!lit && k < 5) p.star(x - 5, -43 + sw[k], k === 2 ? 3 : 2, glow)
}
export const sidingKit = () =>
  sheet(
    {
      w: 96,
      h: 76,
      count: 20,
      columns: 5,
      paint(p, n) {
        at(p, 48, 75, () => {
          if (n === 0) bench(p)
          else if (n === 1) luggage(p)
          else if (n < 10) siding(p, n - 2)
          else relay(p, n - 10, n >= 18)
        })
      },
    },
    {
      idle: [[0], 1],
      cases: [[1], 1],
      train: [cycle.map((k) => 2 + k), 7],
      lever: [cycle.map((k) => 10 + k), 7],
      up: [[18, 18, 18, 19], 4],
    },
  )
