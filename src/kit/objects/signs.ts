/** @file 码头告示和海风里的小花。 */
import type { Pixel } from '../art/pixel.ts'

const ink = '#100e2b'

/** @brief 横板、钉子和一张被风掀起边缘的告示。 */
export function notice(p: Pixel, t: number) {
  const rise = Math.round(1 + Math.sin(4 * t))
  p.oval(0, 0, 10, 2, '#0e0e2e99')
  p.rect(-3, -21, 6, 22, ink)
  p.rect(-2, -20, 4, 19, '#955340')
  p.rect(-2, -19, 1, 17, '#e3a052')
  p.rect(-12, -20, 24, 15, ink)
  p.rect(-11, -19, 22, 12, '#934039')
  p.rect(-11, -19, 22, 2, '#e79745')
  p.rect(-11, -12, 22, 1, '#512645')
  for (const x of [-10, 9]) {
    p.rect(x, -17, 1, 2, ink)
    p.rect(x, -17, 1, 1, '#abcdef')
    p.rect(x, -10, 1, 1, '#dcb782')
  }
  p.rect(-7, -19, 14, 13, '#ae6944')
  p.rect(-7, -19, 14, 11, '#ffdb82')
  p.rect(-6, -19, 12, 10, '#fff6cd')
  for (let i = 0; i < 3; i++) p.rect(-5, -16 + i * 2, 10 - (i === 2 ? 4 : 0), 1, '#91544a')
  p.rect(-2, -20, 4, 2, ink)
  p.rect(-1, -20, 2, 2, '#ff4d62')
  p.rect(4, -10 - rise, 3, 2, '#fffeea')
  p.rect(5, -9 - rise, 2, 1 + rise, '#dd9858')
  p.rect(6, -8 - rise, 1, 1 + rise, '#8a504b')
}

/** @brief 花冠迎风偏转，花心与花粉可反映开关状态。 */
export function flower(p: Pixel, on: boolean, t: number) {
  const x = Math.round(Math.sin(3 * t) * 1.7)
  const y = -13 + Math.round(0.7 * Math.sin(2 * t))
  p.oval(0, 0, 8, 1, '#0c0d2c77')
  p.line(0, 0, x, y, ink)
  p.line(1, 0, x + 1, y, '#64e7be')
  for (const sign of [-1, 1]) {
    p.line(0, -2, sign * 5, -5, ink)
    p.oval(sign * 4, -5, 3, 2, '#15586e')
    p.oval(sign * 4, -6, 3, 1, '#45c69a')
    p.rect(sign * 6, -7, 2, 1, '#89eab0')
  }
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / 5 + x * 0.09
    const px = Math.round(x + 4 * Math.cos(angle))
    const py = Math.round(y + 4 * Math.sin(angle))
    p.oval(px, py, 3, 3, ink)
    p.oval(px, py, 2, 2, on ? '#6dfeea' : '#ac73ff')
    p.rect(px - 1, py - 2, 2, 2, on ? '#dcfff8' : '#ffe1ff')
  }
  p.oval(x, y, 3, 3, '#432152')
  p.oval(x, y, 2, 2, '#ffab26')
  p.rect(x - 1, y - 1, 2, 2, '#fff78f')
  if (on) p.glow(x, y, 12, '#5fffea', 0.24)
  const u = (t * 0.5) % 1
  if (u < 0.84) p.star(3 + Math.sin(u * 7) * 3, y - 6 - u * 8, u < 0.4 ? 1 : 0, '#fff5ae')
}
