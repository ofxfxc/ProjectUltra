/** @file 海底气象台的绘图工具。共用一套暗部色阶，灯光在不同的房间使用不同颜色。 */
import { random } from '../../../kit/art/pixel.ts'
import { strip, type Strip } from '../strip.ts'
import { type Pixel, facet, tile } from '../iris/ink.ts'
export { random, facet, tile, type Pixel }
export const ink = '#080b1d',
  trench = '#0f1431',
  blue = '#182451',
  gulf = '#273a6a',
  rim = '#436599',
  cyan = '#2bb6c5',
  mist = '#8df6df',
  foam = '#e5fff2',
  milk = '#fff2be',
  peach = '#ffac63',
  gold = '#ffd05e',
  copper = '#a85238',
  rust = '#602840',
  plum = '#3d2048',
  wine = '#941f46',
  red = '#f83c4c',
  rose = '#ff8171'
export const ring = [0, 1, 2, 3, 4, 5, 6, 7]
export const swing = [0, 1, 2, 3, 4, 3, 2, 1]

/** @brief 使用整数像素，标出示例图的作者与许可。 */
export function sheet(art: Strip, tags: Parameters<typeof strip>[1]) {
  return strip(art, tags, 'The Weather Below · ProjectUltra / MIT')
}
export function background(paint: Strip['paint'], count = 5) {
  return sheet({ w: 384, h: 108, count, paint }, { idle: [count === 5 ? swing : ring, 5] })
}
/** @brief 移动并镜像局部坐标。x 对应镜像前后的同一中心像素。 */
export function at(p: Pixel, x: number, y: number, flip: boolean, draw: () => void) {
  p.c.save()
  p.c.translate(x + (flip ? 1 : 0), y)
  if (flip) p.c.scale(-1, 1)
  draw()
  p.c.restore()
}
export function orb(p: Pixel, x: number, y: number, r: number, ...colors: string[]) {
  for (const color of colors) {
    p.oval(x, y, r, r, color)
    if (--r < 0) break
  }
}
/** @brief 竖向金属构件，亮面偏左。 */
export function pipe(p: Pixel, x: number, top: number, h: number, w = 8) {
  p.rect(x, top, w, h, ink)
  p.rect(x + 1, top, w - 3, h, gulf)
  p.rect(x + 1, top, 1, h, rim)
  p.rect(x + 3, top, 1, h, '#365480')
  p.rect(x + w - 3, top, 1, h, blue)
  for (let y = top + 5; y < top + h - 4; y += 29) {
    p.rect(x - 1, y, w + 2, 4, ink)
    p.rect(x, y, w, 1, copper)
    p.rect(x + 1, y, 2, 1, peach)
    p.rect(x, y + 1, w, 1, rust)
  }
}
/** @brief 每块玻璃下方同高度的唇边。玻璃和地面分开修改。 */
export function sill(p: Pixel, silver = false) {
  p.rect(0, 100, 384, 8, ink)
  p.rect(0, 100, 384, 1, silver ? mist : rim)
  p.rect(0, 101, 384, 1, gulf)
  p.rect(0, 102, 384, 3, blue)
  for (let i = 0; i < 384; i += 24) {
    p.rect(i, 100, 1, 5, ink)
    p.rect(i + 3, 102, 2, 1, rim)
    p.rect(i + 4, 103, 1, 1, trench)
    p.rect(i + 9, 105, 14, 1, trench)
  }
}
