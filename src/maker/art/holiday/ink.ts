/** @file 《影子放假那天》的画片。灯光共用暖黄色，金属和阴影用蓝紫色区分。 */
import { strip, type Strip } from '../strip.ts'
import type { Pixel } from '../iris/ink.ts'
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
/** @brief 局部平移和翻转，所有图层的原点按像素对齐。 */
export function at(p: Pixel, x: number, y: number, paint: () => void, flip = false) {
  p.c.save()
  p.c.translate(x + (flip ? 1 : 0), y)
  if (flip) p.c.scale(-1, 1)
  paint()
  p.c.restore()
}
export function disc(p: Pixel, x: number, y: number, r: number, ...colors: string[]) {
  for (const color of colors) {
    p.oval(x, y, r, r, color)
    r--
  }
}
/** @brief 裁片水平环绕，云和楼顶在接缝处保持连续。 */
export function wrap(p: Pixel, x: number, y: number, w: number, h: number, color: string, size = 384) {
  const a = ((Math.round(x) % size) + size) % size
  const left = Math.min(size - a, Math.round(w))
  if (left > 0) p.rect(a, y, left, h, color)
  if (left < w) p.rect(0, y, w - left, h, color)
}
export function box(p: Pixel, x: number, y: number, w: number, h: number, rim: string, face: string) {
  p.rect(x, y, w, h, rim)
  p.rect(x + 1, y + 1, w - 2, h - 2, face)
}
