/** @file 两个旅行伙伴的小头像。以发顶为原点，地图、战斗和小过场共用方向与表情。 */
import {
  type Pixel,
  at,
  tile,
  facet,
  disc,
  ink,
  night,
  blue,
  sky,
  gold,
  butter,
  light,
  peach,
  red,
  bronze,
  apricot,
  white,
  wine,
  mint,
  jade,
} from './ink.ts'

export type Face = {
  direction: 'down' | 'up' | 'right'
  blink?: boolean
  mouth?: 'grin' | 'talk' | 'hurt'
  sway: number
}
export const skin = '#ffdda0',
  blush = '#f98971',
  seaHair = '#303163',
  shine = '#6866a8',
  strand = '#979de1'
export const cocoa = '#622944',
  nut = '#b35838',
  toast = '#ec8441',
  biscuit = '#ffe8a3'

function tuft(p: Pixel, d: number) {
  // 用两笔翘起的笔锋作发尾。转身后束发仍在头的后方。
  tile(
    p,
    seaHair,
    ink,
    [0, 4],
    [-4, 2],
    [-8, 3],
    [-10, 6],
    [-10, 10 + d],
    [-12, 12 + d],
    [-8, 12 + d],
    [-9, 15 + d],
    [-5, 13 + d],
    [-3, 9 + d],
    [0, 10],
  )
  facet(p, night, [-2, 4], [-6, 6], [-9, 12 + d], [-8, 8], [-4, 4])
  p.line(-8, 6, -6, 4, shine)
  p.line(-6, 4, -4, 4, strand)
  p.line(-5, 10 + d, -5, 12 + d, shine)
  p.line(-10, 12 + d, -8, 11 + d, blue)
  p.line(-5, 4, -6, 6, sky)
}
function tie(p: Pixel, x: number, y: number, side: boolean, d: number) {
  at(p, x, y, () => {
    p.line(0, 0, -2, 6 + d, ink)
    p.line(1, 0, -1, 6 + d, gold)
    p.rect(-3, 6 + d, 3, 3, ink)
    p.rect(-2, 6 + d, 1, 2, side ? mint : jade)
    p.rect(0, -1, 3, 4, ink)
    p.rect(-2, 0, 5, 2, ink)
    p.line(-4, -2, 3, 1, ink)
    p.line(-4, -3, 2, 0, gold)
    p.rect(-4, -3, 1, 1, light)
    disc(p, 0, 0, 2, wine, gold)
    p.star(0, 0, 1, butter)
  })
}
function eyes(p: Pixel, x: number, y: number, face: Face) {
  const side = face.direction === 'right'
  for (const i of side ? [0] : [-1, 1]) {
    const u = x + i * 4
    p.rect(u - 1, y + 3, 3, 1, blush)
    if (face.blink || face.mouth === 'hurt') {
      p.rect(u - 1, y + 1, 3, 1, ink)
      if (face.mouth === 'hurt') p.rect(u + (i < 0 ? -1 : 1), y, 1, 1, ink)
    } else {
      p.rect(u - 1, y, 2, 3, ink)
      p.rect(u - 1, y + 3, 2, 1, wine)
      p.rect(u - 1, y, 1, 1, white)
    }
  }
  const m = side ? x + 1 : 0
  if (face.mouth === 'talk') {
    p.rect(m - 1, y + 4, 3, 2, wine)
    p.rect(m, y + 5, 1, 1, red)
  } else if (face.mouth === 'grin') {
    p.rect(m - 1, y + 4, 3, 1, wine)
    p.rect(m, y + 5, 1, 1, white)
  } else p.rect(m - 1, y + 5, 2, 1, bronze)
}
export function reedHead(p: Pixel, f: Face) {
  const side = f.direction === 'right',
    back = f.direction === 'up'
  if (!back) at(p, side ? -5 : -7, side ? 1 : 2, () => tuft(p, f.sway))
  for (const i of [-1, 1])
    at(
      p,
      0,
      0,
      () => {
        tile(p, night, ink, [4, 5], [9, 8], [9, 13], [11, 15], [9, 15], [10, 18], [5, 17], [3, 11])
        p.rect(8, 13, 1, 3, shine)
      },
      i < 0,
    )
  p.oval(0, 10, 10, 9, ink)
  p.oval(0, 9, 9, 8, seaHair)
  p.oval(0, 12, 9, 6, night)
  if (!back) {
    const x = side ? 3 : 0
    p.oval(x, 13, side ? 6 : 8, 6, ink)
    p.oval(x, 13, side ? 5 : 7, 5, peach)
    p.oval(x, 14, side ? 5 : 7, 4, skin)
    p.rect(x - 2, 18, 5, 1, peach)
    if (side) {
      p.rect(8, 12, 2, 3, ink)
      p.rect(8, 13, 1, 2, skin)
      p.oval(-2, 14, 2, 2, ink)
      p.oval(-2, 14, 1, 1, peach)
    }
    eyes(p, side ? 6 : 0, 11, f)
    // 刘海分三束，眼睛旁的轮廓保留一像素空气。
    tile(
      p,
      seaHair,
      ink,
      [-9, 8],
      [-2, 4],
      [7, 5],
      [10, 9],
      [7, 8],
      [8, 10],
      [4, 9],
      [2, 7],
      [-1, 11],
      [-2, 10],
      [-1, 7],
      [-5, 10],
      [-6, 14],
      [-8, 12],
    )
    p.oval(0, 6, 7, 3, seaHair)
    p.line(-6, 9, -7, 12, shine)
    p.line(2, 6, 0, 9, shine)
    if (side) {
      p.oval(-4, 9, 5, 4, night)
      p.oval(-4, 7, 5, 3, seaHair)
      p.line(3, 7, 1, 12, ink)
      p.line(1, 12, 0, 10, ink)
      p.line(1, 8, 1, 11, seaHair)
      p.line(0, 8, 0, 10, seaHair)
      p.rect(-2, 15, 1, 2, gold)
    }
  } else {
    p.oval(0, 11, 9, 5, night)
    p.rect(-6, 13, 13, 3, seaHair)
    p.line(-6, 13, -3, 16, shine)
    p.line(7, 12, 5, 15, shine)
    p.line(-4, 15, -7, 17, ink)
  }
  p.line(-2, 3, 1, 0, ink)
  p.line(1, 0, 4, 0, ink)
  p.line(1, 1, 3, 1, shine)
  p.rect(-6, 5, 3, 1, shine)
  p.rect(-4, 4, 8, 1, shine)
  p.rect(0, 4, 2, 1, strand)
  p.line(4, 5, 7, 6, shine)
  p.rect(5, 5, 1, 1, strand)
  if (back) at(p, 2, 1, () => tuft(p, f.sway), true)
  tie(p, back ? 6 : side ? -6 : -7, 8, side, f.sway)
}

function whiskers(p: Pixel, x: number, y: number) {
  p.line(x, y, x + 5, y - 1, ink)
  p.line(x, y + 1, x + 4, y + 2, ink)
  p.line(x, y, x + 4, y - 1, light)
  p.line(x, y + 1, x + 3, y + 2, butter)
}
export function kitHead(p: Pixel, f: Face) {
  const side = f.direction === 'right',
    back = f.direction === 'up'
  for (const i of [-1, 1]) {
    const x = i * (side ? 6 : 8)
    disc(p, x, 5, 4, ink, nut, cocoa, blush)
    p.rect(x - 1, 2, 3, 1, peach)
  }
  const shift = side ? 2 : 0
  p.oval(0, 10, 11, 9, ink)
  p.oval(0, 10, 10, 8, cocoa)
  p.oval(0, 9, 10, 7, nut)
  p.oval(0, 8, 9, 6, toast)
  p.rect(-6, 4, 3, 1, peach)
  p.rect(-4, 3, 6, 1, peach)
  p.line(-4, 3, -1, 0, ink)
  p.line(-1, 0, 0, 2, ink)
  p.line(-1, 1, -2, 3, toast)
  p.line(0, 3, 3, 1, ink)
  p.rect(2, 2, 2, 1, apricot)
  if (back) {
    p.line(-5, 11, -1, 14, nut)
    p.line(6, 10, 2, 14, nut)
    p.line(-5, 10, -3, 10, peach)
    return
  }
  p.oval(shift, 13, side ? 9 : 11, 6, ink)
  p.oval(shift, 13, side ? 8 : 10, 5, peach)
  p.oval(shift, 12, side ? 8 : 10, 5, biscuit)
  const nose = side ? 8 : 0
  for (const i of side ? [1] : [-1, 1]) {
    const x = side ? 5 : i * 6
    p.rect(x - 1, 7, 3, 1, cocoa)
    p.rect(x - 1, 13, 3, 1, blush)
    if (f.blink || f.mouth === 'hurt') {
      p.line(x - 1, 11, x, 10, ink)
      p.line(x, 10, x + 1, 11, ink)
    } else {
      p.rect(x - 1, 9, 3, 3, ink)
      p.rect(x - 1, 9, 1, 1, white)
      p.rect(x + 1, 9, 1, 1, cocoa)
      p.rect(x, 11, 2, 1, cocoa)
    }
  }
  if (f.mouth === 'talk' || f.mouth === 'grin') {
    p.oval(nose, 15, 2, f.mouth === 'talk' ? 2 : 1, wine)
    p.rect(nose - 1, 15, 2, 1, white)
    p.rect(nose, 16, 1, 1, red)
  }
  p.oval(nose - 2, 13, 2, 1, white)
  p.oval(nose + 1, 13, 2, 1, white)
  p.rect(nose - 1, 11, 3, 2, ink)
  p.rect(nose, 13, 1, 2, cocoa)
  if (!f.mouth) p.rect(nose - 1, 14, 3, 1, cocoa)
  for (const [x, y] of [
    [-3, 12],
    [-2, 13],
    [2, 12],
  ])
    p.rect(nose + x, y, 1, 1, bronze)
  if (side) {
    disc(p, -5, 7, 4, ink, nut, cocoa, blush)
    p.rect(-6, 4, 3, 1, peach)
    at(p, 0, 0, () => whiskers(p, -2, 13), true)
    p.line(0, 11, -3, 10, light)
  } else for (const flip of [false, true]) at(p, 0, 0, () => whiskers(p, 8, 13), flip)
}
