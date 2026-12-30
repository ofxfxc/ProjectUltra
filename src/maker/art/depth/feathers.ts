/** @file 把气压线折进纸翼。羽根保留近处的亮折面，远翼统一压暗。 */
import {
  facet,
  tile,
  mist,
  foam,
  cyan,
  ink,
  blue,
  milk,
  peach,
  red,
  wine,
  gold,
  orb,
  type Pixel,
} from './paint.ts'
import type { Flight } from './flight.ts'

export const paper = '#fff6dc',
  snow = '#fffef4',
  shade = '#91c7ee',
  ice = '#d1f4fc',
  fold = '#567fbf',
  indigo = '#173573'
/** @brief 远翼先收。叠合时露出翼尖的蓝带。 */
export function farWing(p: Pixel, s: Flight) {
  const y = -40 + Math.round(s.wing * 0.93),
    x = -21 - Math.round(s.wing * 0.19)
  tile(p, fold, ink, [-14, 2], [x, y], [-9, y + 6], [11, 0], [2, 11])
  facet(p, ice, [x + 1, y + 1], [-10, y + 6], [-2, -3])
  facet(p, indigo, [x + 1, y + 2], [-5, -3], [-12, 0])
  p.line(x + 2, y + 6, -10, y + 9, cyan)
  p.line(x + 3, y + 7, -9, y + 10, mist)
}
/** @brief 三片展开的尾羽。双叉用两种不同色温的纸。 */
export function tail(p: Pixel, s: Flight) {
  const t = s.tail
  tile(p, fold, ink, [4, 0], [25, 0], [48, 10 + t], [32, 13 + t], [17, 10])
  tile(p, snow, ink, [2, 6], [20, 5], [47, 30 + t], [23, 24 + t], [6, 16])
  facet(p, shade, [4, 9], [25, 13], [45, 29 + t], [17, 18])
  facet(p, blue, [21, 20], [40, 26 + t], [45, 29 + t], [27, 24 + t])
  tile(p, indigo, ink, [9, 3], [29, 0], [42, 5 + t], [18, 13], [6, 13])
  p.line(24, 2, 39, 5 + t, foam)
  p.line(25, 4, 33, 5 + t, cyan)
}
/** @brief 翼面从竖举到向下扫过身体。气象图的两条锋线与褶皱共用坐标。 */
export function wing(p: Pixel, s: Flight) {
  const y = -47 + s.wing,
    x = 29 + Math.floor(s.wing * 0.23)
  const h = Math.min(0, -23 + Math.floor(s.wing * 0.76))
  const edge = Math.min(49, x + 7)
  const drop = s.wing >= 38
  if (!drop) {
    tile(p, indigo, ink, [8, 8], [edge - 4, y + 13], [edge + 2, y + 8], [edge - 3, h + 14], [15, 13])
    p.line(18, 9, edge - 3, y + 15, cyan)
    tile(p, ice, ink, [-6, 9], [4, h + 6], [x, y], [x - 3, h + 6], [x + 3, h + 2], [25, 7], [12, 14])
    facet(p, shade, [0, 8], [x - 2, y + 4], [21, h + 6], [24, h + 5], [13, 12])
    facet(p, paper, [-5, 9], [5, h + 7], [x - 1, y + 2], [2, 8])
    facet(p, snow, [4, h + 8], [x - 3, y + 5], [11, h + 5])
    p.line(-3, 7, x - 1, y + 1, fold)
    p.line(1, 9, x - 2, y + 5, snow)
    const a = Math.round((x + 5) * 0.5),
      b = Math.round((y + h + 7) * 0.5)
    p.line(a - 3, b + 3, a + 5, b + 8, red)
    p.line(a - 4, b + 4, a + 4, b + 9, wine)
    p.rect(a - 2, b + 4, 2, 2, peach)
    p.rect(a + 2, b + 6, 2, 2, peach)
    const markY = Math.round(b + (9 - b) * 0.64)
    orb(p, 10, markY, 4, indigo, snow, gold, milk)
    p.line(15, markY + 4, 21, h + 9, fold)
  } else {
    const end = 16 + Math.round((s.wing - 38) * 0.72)
    tile(p, indigo, ink, [0, 7], [21, -5], [47, y + 5], [33, 11], [45, end - 4], [13, 14])
    tile(p, snow, ink, [-6, 9], [12, 1], [25, 6], [46, end], [24, end - 3], [11, 19])
    facet(p, shade, [-4, 9], [28, 12], [44, end - 1], [21, 16])
    p.line(2, 10, 43, end - 2, fold)
    p.line(24, end - 4, 30, Math.round(end * 0.4) + 2, red)
    orb(p, 12, 12, 4, indigo, snow, gold, milk)
  }
}
