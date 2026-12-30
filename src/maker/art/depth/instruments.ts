/** @file 海水压力表、发光的示波管和通话装置。 */
import {
  orb,
  at,
  ink,
  blue,
  rim,
  trench,
  gulf,
  cyan,
  mist,
  gold,
  milk,
  rust,
  copper,
  peach,
  red,
  type Pixel,
} from './paint.ts'

/** @brief 指针独立于刻度，数字以几何刻线代替。 */
export function gauge(p: Pixel, x: number, y: number, r: number, angle: number, warm = false) {
  orb(p, x, y, r, ink, gulf, peach, copper, rust, ink, warm ? milk : blue)
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * (0.75 + (i * 1.5) / 16)
    const from = r - 7,
      to = from - (i % 4 ? 1 : 3)
    p.line(
      x + Math.cos(a) * from,
      y + Math.sin(a) * from,
      x + Math.cos(a) * to,
      y + Math.sin(a) * to,
      i >= 14 ? red : warm ? copper : mist,
    )
  }
  for (let i = -1; i < 2; i++)
    p.line(
      x + i - Math.cos(angle) * 2,
      y - Math.sin(angle) * 2,
      x + Math.cos(angle) * (r - 7),
      y + Math.sin(angle) * (r - 7),
      i === 1 ? rust : red,
    )
  orb(p, x, y, 2, ink, copper, milk)
}
export function scope(p: Pixel, x: number, y: number, n: number) {
  at(p, x, y, false, () => {
    p.rect(0, 0, 41, 24, ink)
    p.rect(1, 1, 39, 22, gulf)
    p.rect(1, 1, 39, 1, rim)
    p.rect(2, 3, 37, 19, blue)
    p.rect(4, 4, 25, 16, ink)
    p.rect(29, 6, 1, 12, trench)
    p.rect(6, 5, 21, 14, '#123c66')
    p.rect(5, 6, 23, 12, '#123c66')
    for (let i = 8; i <= 27; i += 4) p.rect(i, 6, 1, 12, '#165379')
    p.rect(5, 11, 23, 1, cyan)
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * 5
      const y = 11 - (i === 2 ? n + 2 : i % 2 ? 3 : 0)
      p.line(x, 11, x + 2, y, mist)
      p.line(x + 2, y, x + 3, 13, mist)
      p.line(x + 3, 13, x + 4, 11, mist)
    }
    orb(p, 34, 7, 3, ink, copper, gold)
    p.rect(32, 12, 5, 7, ink)
    for (let i = 0; i < 3; i++) p.rect(33, 13 + i * 2, 3, 1, n % 3 === i ? gold : rim)
  })
}
/** @brief 红铜舱壁使用上下两排铆钉。 */
export function panel(p: Pixel, x: number, y: number, w: number, h: number) {
  p.rect(x, y, w, h, ink)
  p.rect(x + 1, y + 1, w - 2, h - 2, trench)
  p.rect(x + 1, y + 1, w - 2, 1, gulf)
  p.rect(x + 1, y + 2, 1, h - 4, blue)
  for (const a of [x + 2, x + w - 4])
    for (const b of [y + 2, y + h - 4]) {
      p.rect(a, b, 2, 2, ink)
      p.rect(a, b, 1, 1, rim)
    }
}
