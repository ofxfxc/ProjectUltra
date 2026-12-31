/** @file 《多出来的一站》。黄昏钠灯、海军蓝搪瓷、旧漆、青铜和夜光玻璃共用的调色盘。 */
import { strip, type Strip } from '../strip.ts'
import type { Pixel } from '../iris/ink.ts'
export { at, disc, wrap, box } from '../shapes.ts'
export { type Pixel, tile, facet } from '../iris/ink.ts'
export { random } from '../../../kit/art/pixel.ts'

export const ink = '#0b0b1e',
  tar = '#18142c',
  navy = '#212046',
  steel = '#313469',
  indigo = '#464b90',
  mauve = '#7668ab',
  lilac = '#b691cf',
  petal = '#ffd1ce',
  blush = '#f28796',
  wine = '#6d294a',
  plum = '#452447',
  brown = '#7e3c46',
  brick = '#ab3042',
  red = '#e6483f',
  flare = '#ff7143',
  rust = '#af5935',
  amber = '#fa923a',
  gold = '#ffc152',
  glow = '#ffe38a',
  cream = '#fff3bd',
  white = '#fffef4',
  bay = '#193756',
  pine = '#105676',
  reef = '#138aa3',
  teal = '#1dc7be',
  mint = '#6cfff1',
  ice = '#c8ffff',
  sky = '#82ccee',
  blue = '#4477ba'
export const sw = [0, 1, 2, 1, 0, -1, -2, -1]
export const cycle = sw.map((_, i) => i)
export function sheet(spec: Strip, clips: Parameters<typeof strip>[1]) {
  return strip(spec, clips, 'One Stop Further · ProjectUltra / MIT')
}
/** @brief 站牌与车身上的搪瓷数字。固定列宽保证更换站号时不发生水平抖动。 */
export function number(p: Pixel, x: number, y: number, digits: string, color: string, unit = 1) {
  const glyphs = [
    '75557',
    '26227',
    '71747',
    '71717',
    '55711',
    '74717',
    '74757',
    '71111',
    '75757',
    '75717',
  ]
  for (const digit of digits) {
    const glyph = glyphs[Number(digit)]
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++)
        if (Number(glyph[j]) & (4 >> i)) p.rect(x + i * unit, y + j * unit, unit, unit, color)
    x += 4 * unit
  }
}
/** @brief 车头和车票上反复出现的燕尾徽章。 */
export function crest(p: Pixel, x: number, y: number, color = cream, dot = gold) {
  for (const sign of [-1, 1]) {
    p.line(x + sign * 7, y - 3, x + sign * 4, y - 2, color)
    p.line(x + sign * 5, y - 2, x + sign * 2, y + 1, color)
    p.line(x + sign * 5, y - 1, x + sign * 3, y + 1, color)
    p.line(x, y + 1, x + sign * 3, y + 4, color)
  }
  p.rect(x - 2, y, 5, 2, color)
  p.star(x, y - 2, 1, dot)
}
