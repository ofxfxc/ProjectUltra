/** @file 以深色轮廓分隔亮纸、群青和铜扣。色表也用于同一张图的受击闪色。 */
import { Stamp } from '../stamp.ts'
import { facet, Pen } from '../../../kit/art/pixel.ts'
export { facet }
export class Pixel extends Pen<Stamp> {}
export const ink = '#100e27',
  night = '#211943',
  plum = '#49346c',
  violet = '#725aa0',
  blue = '#304777',
  deep = '#17658c',
  sea = '#139ca7',
  mint = '#62e4cc',
  ice = '#c6fff0',
  shadow = '#8c9aca',
  shade = '#c4ceed',
  paper = '#fff4dd',
  white = '#fffefa',
  sienna = '#a24140',
  brick = '#c33754',
  red = '#ff5162',
  pink = '#ff9b74',
  brass = '#df7b3c',
  gold = '#ffc555',
  lemon = '#fff599'

/** @brief 有色填充与一像素闭合轮廓。 */
export function tile(p: Pixel, color: string, border: string, ...v: [number, number][]) {
  facet(p, color, ...v)
  for (let i = 0; i < v.length; i++) p.line(...v[i], ...v[(i + 1) % v.length], border)
}

/** @brief 星形扣。 */
export function pin(p: Pixel, x: number, y: number) {
  tile(
    p,
    gold,
    sienna,
    [x, y - 4],
    [x + 1, y - 1],
    [x + 4, y],
    [x + 1, y + 1],
    [x, y + 4],
    [x - 1, y + 1],
    [x - 4, y],
    [x - 1, y - 1],
  )
  p.star(x, y, 2, lemon)
}
