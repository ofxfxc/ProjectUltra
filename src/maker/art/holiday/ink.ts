/** @file 《影子放假那天》的画片。灯光共用暖黄色，金属和阴影用蓝紫色区分。 */
import { strip, type Strip } from '../strip.ts'
export { at, disc, wrap, box } from '../shapes.ts'
export { random } from '../../../kit/art/pixel.ts'
export { facet, tile, type Pixel } from '../iris/ink.ts'
export const ink = '#100d29',
  soot = '#211934',
  plum = '#3e2144',
  bark = '#763348',
  brick = '#bc4146',
  coral = '#ec5743',
  zest = '#ff8351',
  peach = '#ffae70',
  amber = '#ffc75f',
  gold = '#ffe099',
  lamp = '#fff6c8',
  white = '#fffeec',
  navy = '#221e4a',
  dark = '#36305d',
  slate = '#464474',
  wet = '#596399',
  pearl = '#a1b8d6',
  ice = '#dbedf4',
  forest = '#11354c',
  ocean = '#1a5671',
  lake = '#16869a',
  teal = '#36caba',
  mint = '#95ffd3',
  pink = '#ff88a3'
export const wave = [0, 1, 2, 3, 3, 2, 1, 0],
  tick = [0, 1, 2, 3, 4, 5, 6, 7]
export function sheet(p: Strip, clips: Parameters<typeof strip>[1]) {
  return strip(p, clips, 'A Day Off · ProjectUltra / MIT')
}
export function single(w: number, h: number, paint: Strip['paint']) {
  return sheet({ w, h, count: 1, paint }, { idle: [[0], 1] })
}
