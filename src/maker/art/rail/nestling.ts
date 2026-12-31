/** @file 旧厂窗前的归燕。平飞与收翅用独立图格，方向由播放者决定。 */
import {
  type Pixel,
  sheet,
  tile,
  at,
  ink,
  navy,
  steel,
  red,
  amber,
  gold,
  glow,
  cream,
  white,
  bay,
  pine,
  reef,
  mint,
  sky,
  sw,
  cycle,
} from './ink.ts'

function head(p: Pixel, k: number) {
  p.oval(0, -5, 5, 5, ink)
  p.oval(0, -5, 4, 4, bay)
  p.rect(-3, -8, 5, 2, pine)
  p.rect(-2, -9, 4, 1, reef)
  p.rect(0, -9, 2, 1, sky)
  p.rect(1, -8, 3, 4, ink)
  p.rect(2, -7, 1, k === 4 ? 0 : 2, white)
  p.rect(4, -5, 4, 1, ink)
  p.rect(4, -6, 2, 1, amber)
  p.rect(2, -4, 2, 2, red)
  p.rect(1, -3, 2, 1, amber)
  p.rect(-1, -4, 2, 3, cream)
}
function wing(p: Pixel, k: number) {
  const tip = [-1, -7, -12, -7, -2, 6, 10, 8][k]
  tile(
    p,
    navy,
    ink,
    [0, 0],
    [-5, tip >> 1],
    [-17, tip],
    [-10, tip > 0 ? tip + 1 : tip + 3],
    [-11, Math.round(tip * 0.66) + 3],
    [-3, 3],
  )
  p.line(-14, tip, -6, tip >> 1, reef)
  p.line(-10, tip + 2, -3, 0, pine)
  p.line(-7, Math.round(tip * 0.6) + 2, -4, 1, sky)
  p.rect(-4, -1, 2, 1, mint)
}
export function returning(p: Pixel, k: number) {
  at(p, 2, sw[k], () => {
    at(p, -1, -4, () => wing(p, (k + 1) % 8))
    for (const y of [-7, 5]) {
      tile(p, steel, ink, [-5, -2], [-18, y], [-12, -1], [-5, 0])
      p.line(-14, y * 0.75, -8, -1, sky)
    }
    p.oval(-3, -2, 9, 5, ink)
    p.oval(-2, -2, 7, 4, cream)
    p.oval(-4, -3, 6, 4, bay)
    p.rect(-1, 0, 4, 2, white)
    p.rect(-1, -2, 4, 2, glow)
    at(p, 4, 0, () => head(p, k))
    at(p, -1, -3, () => wing(p, k))
  })
}
function perch(p: Pixel, k: number) {
  p.line(-1, -4, -7, 2, ink)
  p.line(-2, -4, -9, -1, ink)
  p.oval(0, -4, 5, 5, ink)
  p.oval(1, -4, 3, 4, cream)
  p.oval(-2, -4, 2, 4, bay)
  p.line(-1, -6, -4, -2, reef)
  at(p, 1, -4 + (k === 5 ? 1 : 0), () => head(p, k))
  p.rect(-2, 0, 2, 1, amber)
  p.rect(2, 0, 2, 1, gold)
}
export function arrivals(p: Pixel, k: number) {
  for (const [i, x] of [-68, -42, 42, 68].entries()) {
    at(p, x, -12, () => perch(p, (k + 5 * i) % 8), i % 2 === 1)
  }
  const n = Number(k >= 5)
  p.star(17, -81, 2 + n, glow)
  p.star(-14, -57, 1 + Number(k < 4), cream)
  p.star(-25, -76, 1 + Number(k === 2), amber)
  for (let i = 0; i < 6; i++) {
    const t = (k + i * 3) % 8
    const dx = 16 + t * 5
    const x = i % 2 ? dx : -dx
    const y = [-86, -88, -61, -72, -64, -71][i] + sw[t]
    p.rect(x, y, 2, 1, t < 4 ? cream : gold)
    if (t < 3) p.line(x, y, x + (i % 2 ? 3 : -3), y, glow)
  }
}
export const migrant = () =>
  sheet(
    {
      w: 42,
      h: 42,
      count: 16,
      columns: 4,
      paint(p, n) {
        if (n < 8) at(p, 21, 24, () => returning(p, n))
        else at(p, 21, 39, () => perch(p, n % 8))
      },
    },
    { idle: [cycle, 13], perch: [cycle.map((x) => 8 + x), 6] },
  )
export const roost = () =>
  sheet(
    {
      w: 172,
      h: 104,
      count: 8,
      columns: 4,
      paint(p, n) {
        at(p, 86, 104, () => arrivals(p, n))
      },
    },
    { idle: [cycle, 7] },
  )
