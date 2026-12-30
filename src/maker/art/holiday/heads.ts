/** @file 两个朋友的发型有相同的外沿，发夹和眼睛交换亮暗。 */
import {
  type Pixel,
  at,
  tile,
  ink,
  navy,
  dark,
  slate,
  wet,
  plum,
  bark,
  brick,
  coral,
  amber,
  lamp,
  forest,
  ocean,
  lake,
  teal,
  mint,
} from './ink.ts'

export interface Look {
  shadow: boolean
  side: boolean
  back: boolean
  blink: boolean
  sway: number
}
export const cheek = '#f6826c',
  skin = '#ffbe8c',
  sun = '#ffdfae'

function fringe(p: Pixel, { shadow, side, back, sway, blink }: Look) {
  const body = shadow ? navy : ocean,
    shade = shadow ? ink : forest
  const top = shadow ? dark : lake,
    light = shadow ? slate : teal
  for (const flip of [false, true]) {
    if (side && flip) continue
    at(
      p,
      0,
      0,
      () => {
        tile(
          p,
          shade,
          ink,
          [-9, 4],
          [-6, 6],
          [-5, 12],
          [-9 + sway, 16],
          [-9 + sway, 14],
          [-12 + sway, 14],
          [-10, 11],
        )
        p.rect(-9, 7, 2, 5, body)
        p.line(-9, 11, -10 + sway, 13, body)
      },
      flip,
    )
  }
  p.oval(0, 7, 10, 8, ink)
  p.oval(0, 7, 9, 7, body)
  p.rect(-9, 5, 19, 6, body)
  p.oval(0, 5, 8, 5, top)
  p.rect(-5, 1, 11, 3, top)
  p.rect(-5, 0, 9, 1, light)
  p.rect(4, 1, 2, 1, light)
  p.rect(-6, 2, 2, 1, light)
  p.rect(-3, 2, 1, 1, light)
  p.line(0, 0, -2, -2, ink)
  p.rect(-4, -2, 3, 1, ink)
  p.line(-1, -1, 1, -3, ink)
  p.rect(1, -3, 3, 1, ink)
  if (back) {
    p.oval(0, 9, 9, 6, ink)
    p.oval(0, 8, 8, 6, body)
    p.oval(0, 5, 8, 5, top)
    p.rect(-6, 3, 3, 1, light)
    p.rect(-2, 3, 4, 1, light)
    for (const x of [-5, -1, 3]) {
      p.rect(x, 12, 3, 3, shade)
      p.rect(x + 1, 11, 1, 3, body)
      p.rect(x + 1, 15, 1, 1, ink)
    }
    return
  }
  const x = side ? 3 : 0
  at(
    p,
    x,
    0,
    () => {
      p.oval(0, 10, side ? 6 : 7, 6, ink)
      if (!shadow) {
        p.oval(0, 10, side ? 5 : 6, 5, cheek)
        p.oval(0, 10, side ? 5 : 6, 4, skin)
        p.rect(-3, 14, 7, 1, skin)
        p.rect(-4, 10, 9, 4, sun)
        if (side) p.rect(5, 11, 2, 2, sun)
      }
      for (const a of side ? [3] : [-3, 3]) {
        p.rect(a - 1, 9, 2, blink ? 1 : 3, shadow ? lamp : ink)
        if (!blink && !shadow) p.rect(a, 11, 1, 1, bark)
        if (blink) p.rect(a - 1, 10, 2, 1, shadow ? amber : plum)
        if (!shadow) p.rect(a + (a < 0 ? -2 : 0), 12, 2, 1, cheek)
      }
      if (!shadow) p.rect(side ? 4 : -1, 13, 2, 1, brick)
      if (!side && !shadow) {
        for (const a of [-7, 6]) p.rect(a, 9, 2, 2, cheek)
      }
    },
    false,
  )
  tile(
    p,
    body,
    shade,
    [-7, 6],
    [side ? 1 : 0, 4],
    [side ? 8 : 7, 5],
    [9, 8],
    [5, 7],
    [6, 8],
    [1, 7],
    [2, 9],
    [-3, 7],
    [-5, 9],
    [-7, 9],
  )
  p.oval(-1, 4, 7, 2, top)
  p.rect(-5, 4, 3, 1, light)
  p.rect(-1, 4, 4, 1, light)
  if (side) {
    p.rect(-9, 7, 7, 5, body)
    p.rect(-7, 10, 4, 3, body)
    p.rect(-3, 8, 3, 3, shade)
    p.rect(-2, 10, 1, 2, shadow ? ink : skin)
    p.rect(-3, 11, 1, 1, shadow ? ink : cheek)
    p.rect(-8, 9, 1, 3, top)
  }
}
export function head(p: Pixel, look: Look) {
  fringe(p, look)
  const x = look.back ? 6 : -7
  if (look.shadow) {
    p.rect(x - 1, 6, 4, 1, wet)
    p.rect(x, 5, 2, 3, slate)
  } else {
    p.rect(x - 2, 6, 5, 2, coral)
    p.rect(x - 1, 5, 3, 4, amber)
    p.star(x, 6, 1, lamp)
    p.rect(x + 1, 7, 1, 1, mint)
  }
}
