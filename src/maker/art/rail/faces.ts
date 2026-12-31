/** @file 近景五种表情。每个元音改变下颚和眉线。四张原画的外框一致，可放入状态卡或放大成对话头像。 */
import { expressions, type CloseUp } from '../expressions.ts'
import { type Actor, wool, skin, fur, bark, honey, shade } from './cast.ts'
import {
  type Pixel,
  at,
  disc,
  tile,
  facet,
  sheet,
  ink,
  tar,
  navy,
  steel,
  indigo,
  blue,
  sky,
  pine,
  reef,
  bay,
  teal,
  mint,
  ice,
  mauve,
  lilac,
  gold,
  rust,
  glow,
  cream,
  white,
  amber,
  wine,
  brick,
  red,
  flare,
  blush,
  brown,
  petal,
} from './ink.ts'

function pupil(p: Pixel, f: CloseUp, x: number, y: number, sign: number, light = false) {
  const rim = light ? mint : ink
  const happy = f.mood === 'smile',
    sad = f.mood === 'sad'
  if (f.blink || happy) {
    p.rect(x - 2, y + 1, 5, 1, rim)
    if (happy) {
      p.rect(x - 1, y, 3, 1, rim)
      p.rect(x + 2 * sign, y + 2, 1, 1, rim)
    }
    return
  }
  const wide = f.mood === 'shock'
  if (wide && !light) p.oval(x, y, 4, 4, white)
  p.oval(x, y, wide ? 1 : 2, wide ? 2 : 3, rim)
  p.rect(x, y - 1, wide ? 1 : 2, wide ? 1 : 2, light ? white : ice)
  if (wide && !light) p.rect(x - 1, y, 3, 2, ink)
  if (f.mood === 'angry') {
    p.line(x - sign * 3, y - 1, x + sign * 3, y - 4, rim)
    p.line(x - sign * 3, y - 2, x + sign * 2, y - 4, rim)
  }
  if (!wide) p.rect(x - 1, y + 2, 2, 1, light ? teal : pine)
  const b = f.mood === 'angry' ? 2 : sad ? -2 : 0
  p.line(x - sign * 2, y - 4 + b, x + sign * 3, y - 5 - b, rim)
  if (sad) {
    p.rect(x + sign * 2, y + 2, 2, 2, sky)
    p.rect(x + sign * 2, y + 2, 1, 1, white)
  }
}
function mouth(p: Pixel, f: CloseUp, x: number, y: number, bright = false) {
  const lip = bright ? mint : wine
  const happy = f.mood === 'smile'
  const open = f.mouth + (f.mood === 'shock' ? 1 : 0)
  if (!open) {
    p.rect(x - 2, y, 5, 1, lip)
    if (happy) {
      p.rect(x - 3, y - 1, 1, 1, lip)
      p.rect(x + 3, y - 1, 1, 1, lip)
    }
    if (f.mood === 'sad') {
      p.rect(x - 2, y + 1, 1, 1, lip)
      p.rect(x + 2, y + 1, 1, 1, lip)
    }
  } else {
    p.oval(x, y, open > 1 ? 3 : 2, open > 1 ? 2 : 1, lip)
    p.rect(x - 1, y - 1, 3, 1, white)
    p.rect(x - 1, y + 1, 3, 1, bright ? teal : blush)
  }
}
function lapel(p: Pixel, who: Actor) {
  const [base, coat, scarf, lit] = {
    pip: [navy, blue, red, cream],
    awl: [bay, pine, gold, glow],
    lumen: [pine, reef, amber, cream],
    mole: [navy, indigo, brick, flare],
  }[who]
  tile(p, base, ink, [2, 43], [5, 38], [13, 34], [30, 33], [39, 38], [42, 43])
  facet(p, coat, [6, 44], [10, 37], [19, 35], [28, 35], [37, 38], [40, 44])
  p.line(6, 39, 13, 36, lit)
  p.line(8, 40, 15, 37, scarf)
  p.line(36, 39, 40, 43, ink)
  tile(p, scarf, ink, [10, 32], [16, 29], [33, 31], [35, 37], [27, 42], [13, 39], [9, 36])
  p.line(14, 36, 25, 39, lit)
  p.line(25, 39, 31, 38, lit)
  disc(p, 29, 39, 3, navy, rust, gold, white)
}
function pip(p: Pixel, f: CloseUp) {
  tile(
    p,
    navy,
    ink,
    [5, 19],
    [10, 9],
    [32, 9],
    [39, 16],
    [39, 24],
    [33, 33],
    [28, 37],
    [20, 36],
    [14, 32],
    [6, 34],
    [7, 29],
    [3, 30],
  )
  facet(p, indigo, [7, 14], [18, 11], [10, 31], [6, 32])
  p.line(7, 17, 5, 25, blue)
  p.oval(25, 23, 12, 12, shade)
  p.oval(26, 24, 11, 11, skin)
  p.rect(21, 31, 11, 3, skin)
  p.oval(12, 26, 4, 4, ink)
  p.oval(13, 26, 4, 3, shade)
  p.line(11, 25, 13, 26, skin)
  disc(p, 12, 30, 2, wine, gold, white)
  p.rect(16, 28, 5, 1, red)
  p.rect(32, 27, 4, 1, red)
  pupil(p, f, 21, 24, -1)
  pupil(p, f, 32, 23, 1)
  mouth(p, f, 28, 31)
  p.rect(27, 26, 2, 1, shade)
  tile(
    p,
    navy,
    ink,
    [8, 16],
    [35, 12],
    [37, 19],
    [32, 17],
    [26, 18],
    [22, 21],
    [23, 18],
    [18, 24],
    [18, 21],
    [14, 28],
    [11, 21],
  )
  p.line(11, 16, 12, 23, steel)
  p.line(13, 19, 13, 23, indigo)
  p.line(22, 15, 19, 19, steel)
  // 耳后的羽饰和带珐琅的帽徽。
  tile(
    p,
    brick,
    ink,
    [4, 14],
    [2, 10],
    [6, 6],
    [13, 3],
    [25, 2],
    [35, 4],
    [40, 8],
    [39, 14],
    [30, 17],
    [14, 18],
  )
  facet(p, red, [4, 11], [10, 6], [22, 3], [34, 5], [39, 9], [21, 10], [13, 14])
  p.line(10, 6, 23, 4, flare)
  p.line(25, 4, 32, 5, flare)
  p.rect(25, 4, 4, 1, cream)
  p.line(4, 12, 17, 15, wine)
  facet(p, navy, [6, 14], [30, 10], [39, 11], [38, 14], [13, 19])
  p.line(9, 15, 25, 12, gold)
  tile(p, navy, ink, [13, 17], [34, 12], [40, 13], [42, 15], [30, 15], [17, 19])
  p.line(21, 17, 34, 14, indigo)
  p.rect(32, 14, 6, 1, sky)
  disc(p, 28, 11, 5, wine, amber, glow, navy, reef, white)
  p.line(23, 11, 16, 9, glow)
  p.line(22, 12, 18, 11, cream)
  p.star(27, 9, 1, white)
}
function awl(p: Pixel, f: CloseUp) {
  for (const sign of [-1, 1])
    at(
      p,
      21,
      0,
      () => {
        tile(p, honey, ink, [8, 16], [17, 13], [21, 15], [20, 26], [17, 30], [11, 27])
        facet(p, blush, [13, 19], [19, 16], [18, 27], [16, 28])
        p.line(18, 16, 16, 26, shade)
        tile(p, rust, ink, [5, 11], [8, 5], [15, 2], [17, 3], [13, 8], [15, 14], [10, 16])
        p.line(9, 6, 14, 4, amber)
        p.line(10, 7, 13, 8, brown)
        p.line(10, 10, 13, 11, gold)
        p.rect(14, 3, 2, 1, cream)
      },
      sign < 0,
    )
  p.oval(22, 22, 15, 14, ink)
  p.oval(22, 22, 14, 13, honey)
  p.oval(23, 22, 13, 13, wool)
  p.oval(25, 29, 9, 6, cream)
  p.oval(13, 27, 3, 3, wool)
  p.oval(33, 28, 3, 2, cream)
  p.oval(15, 27, 3, 1, blush)
  p.rect(32, 27, 3, 1, blush)
  pupil(p, f, 18, 23, -1)
  pupil(p, f, 30, 23, 1)
  p.rect(24, 26, 4, 2, shade)
  p.rect(25, 28, 2, 1, brown)
  mouth(p, f, 26, 31)
  for (const [x, y, r] of [
    [13, 13, 5],
    [20, 11, 7],
    [27, 11, 5],
    [32, 13, 5],
  ]) {
    p.oval(x, y, r, r, ink)
    p.oval(x, y + 1, r, r - 1, wool)
  }
  p.oval(22, 14, 13, 4, wool)
  p.line(13, 10, 20, 6, white)
  tile(p, navy, ink, [6, 14], [22, 11], [37, 13], [37, 17], [22, 16], [7, 18])
  p.line(7, 15, 19, 13, gold)
  p.line(11, 16, 20, 15, amber)
  disc(p, 27, 13, 8, ink, brown, amber, gold, bark, glow, cream, white)
  p.star(30, 9, 2, white)
  p.line(10, 19, 13, 17, honey)
}
function lumen(p: Pixel, f: CloseUp) {
  for (const [x, y, dx] of [
    [6, 5, 10],
    [36, 3, 29],
  ]) {
    p.line(x, y, dx, 17, navy)
    p.line(x + 1, y, dx + 1, 17, teal)
    disc(p, x, y, 3, pine, teal, mint, white)
  }
  p.oval(22, 22, 17, 14, ink)
  p.oval(22, 22, 16, 13, pine)
  p.oval(21, 20, 15, 12, teal)
  p.oval(21, 19, 14, 11, mint)
  p.oval(18, 15, 9, 5, ice)
  p.oval(24, 23, 13, 11, bay)
  p.oval(24, 24, 12, 10, tar)
  p.oval(26, 24, 10, 9, navy)
  p.line(12, 13, 18, 10, white)
  p.line(8, 18, 8, 23, white)
  pupil(p, f, 19, 23, -1, true)
  pupil(p, f, 31, 23, 1, true)
  mouth(p, f, 25, 30, true)
  p.rect(13, 28, 4, 1, reef)
  p.rect(32, 27, 3, 1, reef)
  p.star(9, 15, 2, white)
  p.star(35, 16, 1, ice)
}
function mole(p: Pixel, f: CloseUp) {
  p.oval(21, 22, 18, 14, ink)
  p.oval(21, 22, 17, 13, bark)
  p.oval(10, 19, 4, 8, fur)
  p.oval(23, 28, 12, 8, petal)
  mouth(p, f, 26, 32)
  for (const x of [16, 32]) {
    disc(p, x, 22, 8, ink, rust, gold, navy, pine, reef)
    p.oval(x, 22, 4, 4, sky)
    p.line(x - 3, 23, x + 1, 19, ice)
    p.line(x - 2, 24, x + 2, 20, white)
    if (f.blink || f.mood === 'smile') p.line(x - 2, 23, x + 3, 23, pine)
    if (f.mood === 'shock') p.star(x + 2, 20, 2, white)
    if (f.mood === 'sad') p.rect(x + 2, 26, 2, 4, ice)
  }
  p.oval(25, 27, 4, 2, ink)
  p.rect(25, 26, 2, 1, steel)
  p.line(4, 26, 11, 29, wool)
  p.line(6, 30, 12, 30, cream)
  p.line(36, 28, 42, 26, wool)
  p.rect(36, 30, 5, 1, wool)
  tile(p, indigo, ink, [2, 15], [5, 9], [13, 6], [22, 4], [31, 6], [37, 10], [39, 15], [20, 13], [8, 17])
  p.line(7, 11, 19, 6, mauve)
  p.line(7, 14, 22, 11, lilac)
  p.line(22, 11, 37, 13, mauve)
  p.line(19, 14, 37, 14, navy)
  tile(p, cream, ink, [14, 11], [4, 9], [1, 5], [11, 6])
  p.line(4, 7, 11, 9, gold)
}
export function portrait(p: Pixel, who: Actor, f: CloseUp) {
  lapel(p, who)
  at(p, 0, who === 'lumen' ? Math.max(0, f.tilt) : f.tilt, () => ({ pip, awl, lumen, mole })[who](p, f))
}
function make(who: Actor) {
  return expressions(sheet, (p, f) => portrait(p, who, f))
}
export const pipFace = () => make('pip')
export const awlFace = () => make('awl')
export const lumeFace = () => make('lumen')
export const moleFace = () => make('mole')
