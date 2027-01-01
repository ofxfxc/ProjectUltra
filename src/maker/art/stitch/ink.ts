/** @file 《少了一寸的影子》用色。布料留一圈深线，金属在亮边上留断点。 */
import { strip, type Strip } from '../strip.ts'
import type { Pixel } from '../iris/ink.ts'
export { type Pixel, facet, tile } from '../iris/ink.ts'
export { box, at, disc } from '../shapes.ts'
export { random } from '../../../kit/art/pixel.ts'
export const k = {
  black: '#0d0a1a',
  ink: '#19112b',
  wine: '#3e192f',
  bark: '#68263b',
  brick: '#a03b43',
  rose: '#dd4450',
  peach: '#ff785a',
  apricot: '#ffa564',
  sand: '#ffd288',
  bone: '#fff2c1',
  paper: '#fff8ec',
  sun: '#ffdb48',
  rind: '#9c4632',
  rust: '#ce6432',
  ochre: '#e78935',
  honey: '#ffb739',
  port: '#351c45',
  plum: '#5e2951',
  mauve: '#914372',
  pink: '#db6492',
  light: '#ffadc0',
  navy: '#141933',
  night: '#242348',
  slate: '#3d3c6b',
  grape: '#675597',
  iris: '#9984cc',
  lavender: '#ceb9fc',
  deep: '#1c405c',
  pool: '#1a6576',
  teal: '#269793',
  jade: '#48cfab',
  mint: '#91ffcc',
  ice: '#d7fff4',
  lead: '#303958',
  iron: '#415579',
  blue: '#6385ac',
  zinc: '#9bbddd',
  silver: '#c6e6ea',
} as const
export const sway = [0, 1, 2, 1, 0, -1, -2, -1] as const
export const loop = [0, 1, 2, 3, 4, 5, 6, 7]
export type Dot = [number, number]
export type Facing = 'front' | 'right' | 'back'
export type Mood = 'rest' | 'blink' | 'laugh' | 'call' | 'hit' | 'worry' | 'cheer' | 'thinking'
export interface Acting {
  mood: Mood
  face: Facing
  wave: number
}
export function sheet(spec: Strip, tags: Parameters<typeof strip>[1]) {
  return strip(spec, tags, 'A Stitch Short · ProjectUltra / MIT')
}
/** @brief 缝线沿方向连续滚动，段长用像素计数。 */
export function seam(p: Pixel, a: Dot, b: Dot, color: string, phase = 0, on = 3, off = 2) {
  const [x, y] = a,
    dx = b[0] - x,
    dy = b[1] - y,
    n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))))
  for (let i = 0; i <= n; i++)
    if ((i + phase) % (on + off) < on) p.rect(x + (dx * i) / n, y + (dy * i) / n, 1, 1, color)
}
/** @brief 通过三点作一段弯线，适用于绷紧和松弛的线轴。 */
export function thread(p: Pixel, a: Dot, mid: Dot, b: Dot, color: string) {
  let [x, y] = a
  const steps = Math.max(5, Math.ceil((Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) / 3))
  for (let i = 1; i <= steps; i++) {
    const u = i / steps,
      v = 1 - u
    const xx = Math.round(v * v * a[0] + 2 * u * v * mid[0] + u * u * b[0])
    const yy = Math.round(v * v * a[1] + 2 * u * v * mid[1] + u * u * b[1])
    p.line(x, y, xx, yy, color)
    x = xx
    y = yy
  }
}
