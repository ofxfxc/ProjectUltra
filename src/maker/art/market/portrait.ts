/** @file 夜市近景。44 像素的原画同时用于 1 倍状态栏和 2 倍对白。 */
import { expressions, type CloseUp } from '../expressions.ts'
import {
  type Pixel,
  sheet,
  at,
  disc,
  tile,
  facet,
  ink,
  night,
  white,
  light,
  red,
  peach,
  apricot,
  scarlet,
  wine,
  maroon,
  gold,
  butter,
  pool,
  jade,
  bay,
  mint,
  blue,
  sky,
} from './ink.ts'
import { skin, blush, seaHair, shine, strand, cocoa, nut, toast, biscuit } from './heads.ts'
import { gaze, mouth } from './face.ts'

function lapel(p: Pixel, kit: boolean) {
  const edge = kit ? wine : pool
  const mid = kit ? scarlet : bay
  const top = kit ? red : jade
  const glow = kit ? apricot : mint
  tile(p, kit ? nut : peach, ink, [3, 43], [6, 38], [15, 33], [32, 32], [40, 38], [42, 43])
  facet(p, kit ? toast : white, [9, 43], [11, 38], [18, 36], [32, 34], [38, 38], [40, 43])
  p.line(5, 42, 10, 37, light)
  p.line(34, 40, 37, 43, ink)
  p.line(18, 39, 23, 43, ink)
  p.line(19, 38, 24, 43, scarlet)
  p.line(32, 39, 28, 43, pool)
  tile(
    p,
    edge,
    ink,
    [9, 28],
    [20, 30],
    [37, 29],
    [37, 36],
    [32, 39],
    [25, 42],
    [15, 40],
    [8, 37],
    [6, 34],
  )
  facet(p, mid, [8, 31], [17, 33], [36, 32], [35, 36], [26, 40], [20, 39], [12, 37])
  p.line(9, 33, 21, 38, top)
  p.line(21, 38, 27, 39, top)
  p.line(29, 39, 35, 35, glow)
  p.line(26, 39, 30, 37, edge)
  p.line(16, 35, 21, 37, glow)
  tile(p, top, ink, [13, 34], [13, 38], [5, 42], [8, 37], [5, 36], [7, 34])
  disc(p, 13, 37, 4, ink, kit ? maroon : pool, top)
  p.rect(12, 35, 2, 1, glow)
  p.line(14, 36, 15, 37, mid)
  p.line(14, 40, 19, 41, ink)
  disc(p, 19, 41, 2, wine, gold)
  p.rect(19, 40, 1, 1, light)
}
function pin(p: Pixel, m: CloseUp) {
  const tx = m.mood === 'shock' ? 0 : 2
  p.line(8, 17, 7 + tx, 27, wine)
  p.line(9, 17, 8 + tx, 27, peach)
  p.oval(7 + tx, 26, 2, 3, ink)
  p.oval(7 + tx, 26, 1, 2, jade)
  p.rect(7 + tx, 25, 1, 2, light)
  p.line(2, 11, 14, 18, ink)
  p.line(2, 10, 14, 17, apricot)
  p.line(2, 10, 9, 14, butter)
  disc(p, 8, 15, 4, ink, maroon, red)
  p.star(8, 15, 3, butter)
  p.rect(9, 15, 1, 1, white)
  p.rect(11, 13, 2, 1, gold)
}
function painter(p: Pixel, m: CloseUp) {
  const d = m.mood === 'shock' ? -1 : m.mood === 'sad' ? 2 : 0
  // 后束的飞白和前额的发束落在不同图层。
  tile(
    p,
    seaHair,
    ink,
    [12, 10],
    [8, 5],
    [4, 6],
    [1, 10],
    [0, 25 + d],
    [3, 22 + d],
    [1, 29 + d],
    [7, 25 + d],
    [11, 19],
  )
  p.line(2, 12, 3, 9, shine)
  p.line(3, 9, 6, 7, strand)
  p.line(3, 23 + d, 6, 18, night)
  p.line(4, 24 + d, 5, 22 + d, blue)
  p.oval(23, 19, 17, 16, ink)
  p.oval(23, 19, 16, 15, night)
  p.oval(23, 15, 15, 11, seaHair)
  tile(p, night, ink, [10, 21], [11, 30], [7, 33], [14, 32], [17, 35], [19, 28])
  tile(p, night, ink, [35, 15], [38, 25], [41, 29], [38, 29], [40, 33], [33, 31], [30, 23])
  p.line(37, 25, 39, 28, shine)
  p.line(12, 23, 13, 29, shine)
  p.oval(25, 22, 13, 13, ink)
  p.oval(25, 22, 12, 12, peach)
  p.oval(26, 23, 11, 11, skin)
  p.oval(25, 32, 7, 3, ink)
  p.oval(25, 31, 8, 3, peach)
  p.oval(26, 29, 8, 4, skin)
  p.oval(13, 24, 3, 4, ink)
  p.oval(13, 24, 2, 3, peach)
  p.line(12, 23, 14, 24, blush)
  p.rect(13, 28, 2, 2, gold)
  p.rect(13, 28, 1, 1, light)
  for (const sign of [-1, 1]) gaze(p, m, 26 + 6 * sign, 22, sign)
  p.rect(27, 26, 2, 1, apricot)
  mouth(p, m, 27, 29)
  // 中间一缕盖在眉梢，留出瞳孔高光和泪光。
  tile(
    p,
    seaHair,
    ink,
    [8, 13],
    [12, 8],
    [19, 6],
    [27, 5],
    [35, 8],
    [39, 13],
    [41, 18],
    [37, 16],
    [37, 20],
    [32, 16],
    [30, 13],
    [26, 18],
    [23, 20],
    [24, 14],
    [19, 16],
    [15, 20],
    [14, 24],
    [11, 22],
    [11, 16],
  )
  p.oval(24, 10, 12, 4, seaHair)
  facet(p, night, [11, 15], [21, 13], [16, 16], [14, 21], [13, 17])
  facet(p, night, [26, 13], [31, 10], [24, 19])
  p.line(13, 15, 13, 19, shine)
  p.line(20, 13, 16, 15, shine)
  p.line(26, 15, 30, 10, shine)
  p.line(32, 13, 36, 17, shine)
  p.line(11, 13, 14, 10, shine)
  p.line(14, 10, 22, 8, shine)
  p.rect(18, 8, 4, 2, strand)
  p.rect(24, 8, 5, 1, shine)
  p.rect(26, 8, 2, 1, strand)
  p.line(30, 9, 35, 11, shine)
  p.rect(34, 11, 2, 1, strand)
  p.line(18, 6, 25, 2, ink)
  p.line(25, 2, 30, 3, ink)
  p.line(24, 3, 20, 6, shine)
  p.line(13, 7, 17, 6, sky)
  p.rect(36, 12, 1, 2, sky)
  if (m.mood === 'angry') {
    // 眉峰压到眼睑之上，低分辨率的状态栏也能区分愤怒和难过。
    for (const sign of [-1, 1]) {
      p.line(26 + sign * 2, 21, 26 + sign * 10, 17, ink)
      p.line(26 + sign * 2, 22, 26 + sign * 10, 18, ink)
      p.line(26 + sign * 2, 20, 26 + sign * 6, 18, apricot)
      p.line(26 + sign * 2, 19, 26 + sign * 5, 18, skin)
    }
    p.line(8, 6, 8, 9, scarlet)
    p.line(7, 9, 4, 9, scarlet)
    p.line(10, 10, 12, 10, apricot)
    p.line(10, 11, 10, 12, apricot)
  } else if (m.mood === 'sad') {
    p.line(16, 20, 22, 17, ink)
    p.line(30, 17, 35, 20, ink)
    p.rect(18, 26, 1, 3, white)
    p.rect(35, 26, 1, 2, white)
    p.rect(28, 26, 1, 1, skin)
  }
  pin(p, m)
  if (m.mood === 'shock') p.star(4, 30, 2, white)
}
function otter(p: Pixel, m: CloseUp) {
  const y = m.mood === 'sad' ? 3 : 0
  for (const x of [8, 35]) {
    disc(p, x, 12 + y, 7, ink, cocoa, nut, toast)
    disc(p, x, 13 + y, 4, cocoa, wine, blush)
    p.rect(x - 3, 7 + y, 5, 1, peach)
  }
  p.oval(21, 20, 18, 16, ink)
  p.oval(21, 20, 17, 15, cocoa)
  p.oval(21, 19, 17, 14, nut)
  p.oval(22, 18, 16, 13, toast)
  p.oval(22, 16, 13, 8, apricot)
  tile(p, toast, ink, [14, 8], [18, 4], [17, 2], [22, 5], [28, 3], [27, 6], [31, 6], [30, 9])
  p.oval(23, 9, 9, 3, toast)
  p.line(19, 5, 21, 7, peach)
  p.line(24, 6, 26, 5, peach)
  p.line(10, 13, 13, 10, peach)
  p.rect(14, 9, 5, 1, butter)
  p.rect(20, 9, 2, 1, peach)
  p.oval(23, 26, 17, 11, ink)
  p.oval(23, 26, 16, 10, peach)
  p.oval(24, 25, 16, 10, biscuit)
  p.oval(25, 24, 11, 6, skin)
  for (const sign of [-1, 1]) {
    gaze(p, m, 24 + 9 * sign, 21, sign, true)
    p.oval(25 + 3 * sign, 27, 4, 3, light)
    for (const [u, v] of [
      [4, 26],
      [6, 28],
      [3, 29],
    ])
      p.rect(25 + sign * u, v, 1, 1, nut)
    const x = 23 + 13 * sign
    p.line(x, 28, 23 + 20 * sign, 26, ink)
    p.line(x, 27, 23 + 20 * sign, 25, white)
    p.line(x, 30, 23 + 19 * sign, 32, ink)
    p.line(x, 29, 23 + 19 * sign, 31, butter)
  }
  p.oval(25, 25, 4, 2, cocoa)
  p.oval(25, 24, 3, 2, ink)
  p.rect(23, 23, 3, 1, peach)
  p.rect(25, 26, 1, 4, cocoa)
  mouth(p, m, 25, 29, true)
  p.line(7, 21, 10, 17, apricot)
  if (m.mood === 'angry') {
    p.line(6, 9, 6, 12, scarlet)
    p.line(6, 12, 3, 12, scarlet)
    p.line(8, 15, 8, 13, red)
    p.line(8, 13, 11, 13, red)
  }
}

function face(kit: boolean) {
  return expressions(sheet, (p, m) => {
    lapel(p, kit)
    at(p, 0, m.tilt, () => (kit ? otter(p, m) : painter(p, m)))
  })
}
export const reedFace = () => face(false)
export const kitFace = () => face(true)
