/** @file 纸帽、风向标形的喙与预报员的领结。 */
import {
  at,
  facet,
  tile,
  ink,
  trench,
  rust,
  wine,
  red,
  gold,
  copper,
  foam,
  milk,
  rose,
  mist,
  orb,
  type Pixel,
} from './paint.ts'
import { paper, snow, fold, shade, ice, indigo } from './feathers.ts'
import type { Flight } from './flight.ts'

function eye(p: Pixel, s: Flight) {
  switch (s.eye) {
    case 'hurt':
      p.line(-6, -5, 1, 0, milk)
      p.line(-6, 4, 1, 0, milk)
      p.line(-6, -4, 0, 0, gold)
      p.line(-6, 3, 0, 0, gold)
      break
    case 'smile':
      p.line(-6, 1, -3, -2, milk)
      p.line(-3, -2, 0, 0, milk)
      p.rect(-4, -1, 4, 1, gold)
      break
    case 'closed':
    case 'shut':
      p.rect(-6, 0, 7, 1, gold)
      p.rect(-4, 1, 3, 1, milk)
      break
    case 'open':
      p.oval(-3, -1, 3, 5, gold)
      p.oval(-3, 0, 2, 3, milk)
      p.rect(-4, -3, 2, 5, ink)
      p.rect(-3, -5, 2, 2, foam)
      if (s.storm) {
        p.line(-8, -3, 2, -8, ink)
        p.line(-7, -2, 2, -7, red)
      }
  }
}

export function face(p: Pixel, s: Flight) {
  at(p, -22, -5 + s.dip, false, () => {
    tile(p, ice, ink, [-14, -3], [-7, -15], [2, -16], [23, -18], [15, -2], [22, 11], [-2, 15], [-10, 9])
    facet(p, shade, [2, -12], [21, -17], [13, -3], [18, 8], [6, 6])
    tile(p, trench, ink, [-14, -4], [4, -10], [15, -9], [7, 3], [2, 9], [-9, 10])
    facet(p, indigo, [-7, 7], [2, 4], [10, -5], [6, 3], [1, 8])
    eye(p, s)
    // 喙张开时，上喙仍然指向来风的方向。
    const gap = s.gap
    tile(p, copper, ink, [-20, 5 + gap], [-11, 2], [-6, 6], [-11, 8 + gap])
    tile(p, gold, ink, [-24, 4], [-12, -1], [-6, 4], [-10, 6])
    p.line(-19, 3, -12, 0, milk)
    p.line(-17, 4, -9, 4, copper)
    p.rect(3, 4, 5, 1, rose)
    p.rect(5, 6, 2, 1, red)
    // 折纸报童帽。
    tile(p, paper, ink, [-18, -7], [-4, -14], [8, -26], [7, -18], [18, -20], [10, -10], [-9, -5])
    facet(p, shade, [-1, -13], [7, -24], [4, -13], [13, -18], [10, -11])
    p.line(-14, -8, 10, -13, red)
    p.line(-16, -7, 10, -12, wine)
    orb(p, 2, -13, 4, ink, copper, gold, milk)
    p.star(2, -13, 2, foam)
  })
}
export function chest(p: Pixel, s: Flight) {
  tile(p, ice, ink, [-25, 1], [-18, -8], [7, -5], [28, 5], [15, 12], [2, 20], [-18, 21], [-25, 13])
  facet(p, snow, [-24, 2], [-7, 6], [-4, 17], [-19, 18], [-24, 13])
  facet(p, shade, [-4, 17], [16, 5], [14, 12], [2, 19], [-16, 20])
  p.line(-4, 16, 4, 12, fold)
  const a = 1 + s.dip
  tile(p, red, ink, [-27, a + 4], [-10, a], [2, a - 6], [1, a + 2], [-9, a + 8], [-24, a + 10])
  facet(p, wine, [-23, a + 8], [-2, a + 1], [-8, a + 7], [-22, a + 9])
  p.line(-21, a + 6, -9, a + 2, rose)
  tile(p, red, rust, [-18, a + 8], [-9, a + 11], [8, 29 + s.tail], [-6, 28 + s.tail])
  p.line(-15, a + 10, 4, 27 + s.tail, rose)
  orb(p, -20, a + 10, 5, ink, copper, gold, milk)
  p.star(-20, a + 9, 2, foam)
  const v = Math.round(s.tail * 0.55)
  p.line(-20, a + 15, -19 + v, a + 21, copper)
  tile(p, mist, indigo, [-19 + v, a + 19], [-15 + v, a + 25], [-19 + v, a + 29], [-23 + v, a + 25])
  p.rect(-20 + v, a + 23, 2, 3, snow)
}
