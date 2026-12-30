/** @file 小棠和小墨。近景中同一枚发卡在影子上只留一个浅色的孔。 */
import { expressions, type CloseUp } from '../expressions.ts'
import {
  type Pixel,
  sheet,
  at,
  tile,
  disc,
  facet,
  ink,
  navy,
  dark,
  slate,
  wet,
  plum,
  bark,
  brick,
  coral,
  zest,
  peach,
  amber,
  gold,
  lamp,
  white,
  forest,
  ocean,
  lake,
  teal,
  mint,
} from './ink.ts'
import { skin, cheek, sun } from './heads.ts'

function collar(p: Pixel, shadow: boolean) {
  const lit = shadow ? slate : gold,
    mid = shadow ? navy : amber,
    hem = shadow ? navy : coral
  tile(p, mid, ink, [3, 43], [5, 38], [13, 33], [31, 33], [40, 38], [42, 43])
  p.rect(9, 39, 2, 5, lit)
  p.rect(13, 40, 1, 4, hem)
  p.rect(32, 41, 5, 3, hem)
  if (shadow) {
    tile(p, coral, plum, [5, 34], [9, 29], [33, 31], [38, 37], [32, 43], [17, 41], [9, 43])
    facet(p, amber, [8, 32], [36, 34], [35, 39], [26, 41], [15, 39])
    p.line(17, 37, 28, 39, gold)
    disc(p, 10, 37, 6, ink, brick, zest, amber)
    p.rect(7, 35, 4, 2, gold)
  } else {
    tile(p, hem, plum, [5, 34], [8, 30], [31, 31], [39, 34], [36, 40], [26, 42], [17, 40], [11, 41])
    facet(p, zest, [7, 33], [28, 33], [38, 35], [28, 40], [15, 37])
    p.line(11, 35, 21, 39, peach)
    p.line(29, 40, 37, 35, amber)
    disc(p, 26, 41, 2, ink, teal, mint)
  }
}

function eyes(p: Pixel, a: CloseUp, shadow: boolean) {
  const happy = a.mood === 'smile',
    worried = a.mood === 'sad',
    wide = a.mood === 'shock'
  for (const [x, s] of [
    [17, 1],
    [32, -1],
  ]) {
    const brow = shadow ? slate : bark
    const y = 24
    const blink = a.blink || happy
    const dir = a.mood === 'angry' ? 1 : worried ? -1 : 0
    p.line(x - 3 * s, 18 - dir, x + 2 * s, 18 + dir, brow)
    const edge = shadow ? gold : ink
    if (blink) {
      p.rect(x - 2, y - 1, 5, 2, edge)
      if (happy) {
        p.rect(x - 3, y, 2, 2, edge)
        p.rect(x + 2, y, 2, 2, edge)
      }
    } else if (shadow) {
      p.oval(x, y, wide ? 3 : 2, wide ? 4 : 3, lamp)
      p.rect(x, y - 2, 1, 3, white)
    } else {
      if (wide) p.oval(x, y, 4, 5, white)
      p.rect(x - 2, y - 3, 5, 7, ink)
      p.rect(x - 2 - (s === 1 ? 2 : 0), y - 3, 7, 2, ink)
      p.rect(x - 1, y + 1, 3, 2, ocean)
      p.rect(x, y + 2, 2, 1, teal)
      p.rect(x - 1, y - 2, 2, 2, lamp)
    }
    if (worried) p.rect(x - 1 * s, y + 3, 3, 2, mint)
    if (!shadow) {
      p.rect(x - 2 - 2 * s, 28, 4, 1, cheek)
      p.rect(x - 2, 29, 1, 1, cheek)
    }
  }
  const y = 31
  const rim = shadow ? amber : bark
  if (a.mouth) {
    p.oval(25, y - 1, 3, a.mouth, rim)
    p.oval(25, y - 1, 2, Math.max(0, a.mouth - 1), plum)
    if (a.mouth > 1) p.rect(24, y, 3, 1, cheek)
  } else if (wide) {
    disc(p, 25, y - 1, 1, rim)
  } else {
    p.rect(23, y, 5, 1, rim)
    if (worried || happy) for (const x of [22, 28]) p.rect(x, y + (happy ? -1 : 1), 1, 1, rim)
  }
}

function hair(p: Pixel, a: CloseUp, shadow: boolean) {
  const hi = shadow ? wet : teal,
    base = shadow ? dark : lake,
    shade = shadow ? navy : ocean,
    edge = shadow ? ink : forest
  const shell = shadow ? slate : ink
  tile(
    p,
    edge,
    shell,
    [6, 14],
    [14, 10],
    [35, 11],
    [39, 17],
    [40, 27],
    [43, 31],
    [39, 30],
    [42, 34],
    [38, 33],
    [35, 36],
    [29, 30],
    [15, 34],
    [5, 36],
    [6, 33],
    [1, 34],
    [5, 28],
    [4, 21],
  )
  p.oval(22, 19, 18, 15, shell)
  p.oval(22, 19, 17, 14, shade)
  p.oval(23, 14, 14, 9, base)
  tile(
    p,
    shadow ? ink : cheek,
    ink,
    [10, 13],
    [32, 12],
    [37, 20],
    [37, 27],
    [33, 32],
    [28, 35],
    [21, 35],
    [15, 33],
    [11, 28],
  )
  if (!shadow) {
    p.oval(24, 24, 12, 10, skin)
    p.oval(25, 25, 11, 8, sun)
    p.rect(21, 32, 8, 2, sun)
    p.rect(8, 23, 5, 5, ink)
    p.rect(9, 23, 4, 4, skin)
    p.rect(10, 24, 2, 2, cheek)
  }
  eyes(p, a, shadow)
  tile(
    p,
    shade,
    edge,
    [6, 15],
    [10, 10],
    [29, 7],
    [36, 11],
    [39, 20],
    [36, 17],
    [30, 15],
    [32, 18],
    [21, 15],
    [25, 20],
    [17, 17],
    [14, 20],
    [11, 17],
    [10, 23],
    [6, 28],
  )
  facet(
    p,
    base,
    [6, 16],
    [12, 8],
    [18, 6],
    [26, 6],
    [34, 10],
    [36, 14],
    [25, 12],
    [29, 15],
    [16, 13],
    [20, 16],
    [12, 14],
    [8, 19],
  )
  p.rect(15, 6, 13, 1, hi)
  p.rect(12, 7, 6, 1, hi)
  p.rect(12, 10, 6, 2, hi)
  p.rect(19, 10, 3, 1, hi)
  p.rect(24, 10, 7, 1, hi)
  p.rect(9, 12, 2, 2, hi)
  p.rect(6, 19, 2, 8, base)
  p.line(7, 26, 4, 30, shade)
  p.line(36, 12, 38, 16, base)
  p.line(38, 18, 39, 23, hi)
  p.line(22, 6, 18, 3, shell)
  p.line(18, 3, 13, 4, shell)
  p.line(21, 6, 26, wisp(a), shell)
  p.rect(26, wisp(a), 4, 1, shell)
  p.line(23, 6, 26, 4, shade)
  if (shadow) {
    disc(p, 9, 17, 5, ink, slate, navy)
    p.star(9, 17, 2, wet)
  } else {
    disc(p, 9, 17, 5, bark, coral, zest)
    p.star(9, 17, 4, amber)
    p.star(9, 17, 2, lamp)
    p.rect(11, 19, 2, 2, mint)
  }
}
const wisp = (a: CloseUp) => (a.mood === 'sad' ? 4 : 2)
function face(shadow: boolean) {
  return expressions(sheet, (p, a) => {
    collar(p, shadow)
    at(p, 0, a.tilt, () => hair(p, a, shadow))
  })
}
export const tangFace = () => face(false)
export const micaFace = () => face(true)
