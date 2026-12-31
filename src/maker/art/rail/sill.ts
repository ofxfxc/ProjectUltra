/** @file 九号站的窗户。玻璃按扇拼接，两层拱窗在点灯时换色。 */
import {
  type Pixel,
  box,
  tile,
  random,
  at,
  ink,
  navy,
  steel,
  indigo,
  mauve,
  plum,
  brown,
  rust,
  amber,
  gold,
  glow,
  cream,
  white,
  bay,
  pine,
  sky,
  blue,
} from './ink.ts'

/** @brief 每扇窗的边缘叠上斑驳的旧漆和釉面反光。 */
function arch(p: Pixel, lit: boolean) {
  for (let i = 0; i < 4; i++) {
    const color = [ink, steel, navy, ink][i]
    p.oval(0, -27, 10 - i, 11 - i, color)
    p.rect(i - 10, -27, 21 - 2 * i, 27, color)
  }
  const cap = lit ? amber : indigo
  p.oval(0, -26, 6, 8, cap)
  p.rect(-6, -26, 13, 22, lit ? gold : bay)
  p.rect(-6, -23, 13, 8, lit ? glow : steel)
  for (let x = -6; x < 7; x += 4) {
    p.line(x, -25, x + 1, -26, lit ? cream : mauve)
    p.line(x, -21, x + 3, -24, lit ? cream : indigo)
  }
  p.line(-6, -17, 2, -25, lit ? white : mauve)
  for (const y of [-26, -14, -5]) p.rect(-7, y, 15, 2, ink)
  for (const x of [-3, 2]) p.rect(x, -26, 2, 22, navy)
  for (const x of [-6, 0, 6]) p.line(0, -26, x, x === 0 ? -34 : -31, navy)
  p.rect(-3, -39, 7, 3, ink)
  p.rect(-2, -38, 5, 2, blue)
  p.rect(-1, -36, 3, 2, pine)
  box(p, -11, -4, 23, 5, ink, steel)
  p.rect(-9, -3, 19, 1, lit ? amber : indigo)
}
/** @brief 窗台上保留去年的巢和几根挂到砖墙上的草梗。 */
export function nests(p: Pixel) {
  for (const x of [-10, -7, 5, 9]) p.line(x, -4, x - 2, 2, ink)
  tile(p, brown, ink, [-11, -9], [-3, -7], [4, -8], [11, -9], [8, -3], [5, -1], [-6, -1], [-9, -3])
  for (let i = 0; i < 3; i++) {
    p.line(-8 + i, -7 + i * 2, 5, -4 + i, rust)
    p.line(-7 + i * 4, -7, 6 + i, -5 - i, amber)
  }
  p.line(-11, -9, -4, -6, glow)
  p.line(6, -5, 9, -6, gold)
  p.line(-6, -3, -3, 2, rust)
  p.line(2, -4, 8, -2, amber)
  p.line(-2, -3, 3, -6, gold)
}
export function sill(p: Pixel, lit: boolean) {
  box(p, -85, -49, 171, 49, ink, navy)
  const r = random(914)
  for (let i = 0; i < 8; i++)
    for (let j = -7; j < 7; j++) {
      const x = 11 * j + (i % 2) * 5 - 3,
        y = -45 + i * 5
      p.rect(x, y, 10, 4, r() > 0.65 ? plum : steel)
      if (r() > 0.5) p.rect(x, y, 3, 1, indigo)
    }
  for (const x of [-68, -42, 42, 68]) {
    at(p, x, -3, () => arch(p, lit))
  }
  for (const x of [-83, -55, 55, 83]) {
    box(p, x - 3, -47, 7, 45, ink, pine)
    p.rect(x + 1, -41, 1, 37, steel)
    p.rect(x - 2, -40, 1, 33, blue)
    for (const y of [-44, -39, -11]) box(p, x - 4, y, 9, 5, ink, steel)
    p.rect(x - 3, -38, 7, 1, lit ? gold : sky)
  }
  box(p, -87, -6, 175, 6, ink, steel)
  p.rect(-85, -4, 171, 2, navy)
  for (const x of [-68, -42, 42, 68]) at(p, x, -7, () => nests(p))
}
