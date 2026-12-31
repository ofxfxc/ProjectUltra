/** @file 车班的小比例头像。每次转头都改变脸型、耳朵、遮挡顺序和视线，背面保留辨认人物的主色与配饰。 */
import {
  type Pixel,
  tile,
  facet,
  at,
  disc,
  ink,
  tar,
  navy,
  steel,
  indigo,
  bay,
  mint,
  teal,
  ice,
  sky,
  lilac,
  mauve,
  wine,
  brown,
  brick,
  red,
  flare,
  blush,
  gold,
  amber,
  glow,
  cream,
  white,
  petal,
  rust,
} from './ink.ts'

export const crew = ['pip', 'awl', 'lumen', 'mole'] as const
export type Actor = (typeof crew)[number]
export const angles = ['down', 'up', 'right'] as const
export type Gaze = {
  angle: (typeof angles)[number]
  blink: boolean
  swing: number
  hurt?: boolean
  smile?: boolean
}
export const bark = '#6b3540',
  skin = '#ffaf72',
  shade = '#cf6756',
  wool = '#ffe6ac',
  honey = '#e89b56',
  fur = '#ac675b'

function eye(p: Pixel, f: Gaze, x: number, y: number, colour: string) {
  if (f.blink || f.smile || f.hurt) {
    p.rect(x - 1, y + 1, 3, 1, colour)
    if (f.hurt) p.rect(x, y, 1, 1, colour)
    if (f.smile) p.rect(x - 1, y + 2, 1, 1, colour)
  } else {
    p.rect(x, y - 1, 2, 4, colour)
    p.rect(x, y - 1, 1, 1, white)
  }
}
function cap(p: Pixel, back: boolean, side: boolean) {
  tile(
    p,
    brick,
    ink,
    [-9, -5],
    [-10, -8],
    [-7, -11],
    [2, -12],
    [8, -10],
    [10, -7],
    [8, -4],
    [6, -3],
    [-6, -3],
  )
  facet(p, red, [-8, -7], [-5, -10], [1, -11], [7, -10], [9, -8], [1, -7])
  p.line(-3, -10, 5, -10, flare)
  p.rect(2, -10, 3, 1, glow)
  p.rect(-8, -6, 16, 2, navy)
  p.rect(-7, -6, 15, 1, gold)
  if (back) {
    p.rect(-4, -6, 8, 1, wine)
    p.rect(-2, -6, 4, 1, ink)
  } else {
    const x = side ? 7 : 1
    p.rect(side ? -1 : -6, -4, side ? 13 : 14, 2, ink)
    p.rect(side ? 0 : -4, -4, side ? 11 : 10, 1, steel)
    disc(p, x, -7, 2, wine, gold, white)
    p.line(x - 2, -8, x - 4, -9, cream)
  }
}
/** @brief 列车见习员。朱红帽檐和长辫的摆幅分别取决于朝向和步态。 */
function pip(p: Pixel, f: Gaze, back: boolean, side: boolean) {
  p.oval(0, 0, 9, 7, ink)
  p.oval(-1, 0, 7, 6, navy)
  if (!back) {
    p.oval(side ? 3 : 1, 1, 6, 5, shade)
    p.oval(side ? 4 : 2, 2, 5, 4, skin)
    p.rect(side ? 4 : -3, 1, 6, 3, skin)
    p.rect(side ? 7 : 4, 3, 2, 1, red)
    if (!side) {
      p.oval(-6, 2, 2, 2, shade)
    }
    eye(p, f, side ? 6 : 3, 1, ink)
    p.rect(side ? 8 : 1, 5, 2, 1, wine)
    facet(p, navy, [-7, -4], [7, -5], [5, 0], [4, -2], [0, 0], [0, -2], [-3, 1], [-4, 5], [-7, 3])
    p.rect(-5, -1, 2, 4, steel)
    if (!side) eye(p, f, -2, 1, ink)
    if (side) {
      p.oval(-1, 2, 2, 2, shade)
      p.rect(-1, 2, 1, 1, skin)
      p.rect(-2, 4, 2, 2, gold)
    }
  } else {
    p.line(0, -3, 5, 2, steel)
    p.line(-6, -2, -4, 3, steel)
    p.line(-4, 3, 2, 6, indigo)
  }
  p.line(-8, -2, -7, 2, indigo)
  p.rect(-7, -1, 1, 2, sky)
  if (back || side) {
    const x = side ? -7 : -2
    p.oval(x, 4, 3, 3, ink)
    p.oval(x, 4, 2, 2, steel)
    p.rect(x - 2, 5, 5, 2, red)
    for (let i = 0; i < 3; i++) {
      const u = x + (side ? -i * 3 : i) + Math.round((f.swing * i) / 2)
      p.oval(u, 7 + i * 2, 2, 2, ink)
      p.oval(u, 7 + i * 2, 1, 1, indigo)
    }
  }
  cap(p, back, side)
}
/** @brief 山羊检修工的额灯。转为背面后只露出铜箍和螺帽。 */
function awl(p: Pixel, f: Gaze, back: boolean, side: boolean) {
  for (const sign of [1, -1]) {
    if (sign === 1 && side) continue
    at(
      p,
      0,
      0,
      () => {
        tile(p, honey, ink, [4, -4], [11, -4], [13, 1], [11, 4], [7, 2])
        p.line(8, -2, 11, 2, cream)
        p.line(10, -2, 11, 1, shade)
        tile(p, rust, ink, [2, -4], [3, -8], [7, -11], [9, -10], [7, -7], [7, -4])
        p.line(4, -7, 7, -9, gold)
        p.rect(6, -7, 2, 1, wine)
      },
      sign < 0,
    )
  }
  p.oval(0, 0, 9, 7, ink)
  p.oval(0, 0, 8, 6, honey)
  p.oval(0, -1, 8, 6, wool)
  if (!back) {
    p.oval(side ? 5 : 1, 3, 5, 3, cream)
    if (!side) eye(p, f, -4, 0, brown)
    eye(p, f, side ? 4 : 3, side ? 1 : 0, side ? ink : brown)
    const nose = side ? 8 : 0
    p.rect(nose - 1, 3, 3, 1, shade)
    p.rect(nose, 4, 1, 1, brown)
    p.rect(nose - 1, 5, 3, 1, shade)
    p.rect(side ? 1 : -6, 3, 2, 1, blush)
  }
  p.oval(-2, -4, 6, 4, wool)
  p.oval(4, -5, 4, 3, wool)
  p.line(-6, -6, -1, -8, white)
  p.rect(-8, -5, 17, 3, rust)
  p.rect(-8, -5, 17, 1, navy)
  if (back) {
    disc(p, 0, -5, 2, navy, rust, ink)
    p.line(-6, 1, -4, 3, honey)
    p.line(-1, 4, 2, 3, white)
  } else disc(p, side ? 6 : 0, -5, 4, navy, rust, gold, cream, white)
  if (!back) p.rect(side ? -5 : -7, -4, 2, 1, glow)
}
/** @brief 灯虫的眼睛和触角都能发光。侧面时将远侧的触角缩短一格。 */
function lumen(p: Pixel, f: Gaze, back: boolean, side: boolean) {
  for (const sign of [-1, 1]) {
    const u = sign * 7 + f.swing,
      v = side && sign === 1 ? -8 : -10
    p.line(sign * 2, -3, u, v, ink)
    disc(p, u, v, 2, ink, teal, ice)
  }
  p.oval(0, 0, 8, 7, ink)
  p.oval(0, 0, 7, 6, teal)
  p.oval(0, -1, 7, 5, mint)
  p.oval(-2, -2, 4, 3, ice)
  if (!back) {
    const a = side ? 3 : 0
    p.oval(a, 1, 6, 5, tar)
    if (!side) eye(p, f, -3, 1, mint)
    eye(p, f, a + 2, 1, mint)
    p.rect(a - 1, 4, 2, 1, teal)
  } else {
    p.oval(-3, 1, 2, 2, white)
    p.star(1, 4, 1, ice)
  }
  p.line(-7, -1, -5, -4, white)
  p.rect(-5, -5, 3, 1, white)
}
function mole(p: Pixel, f: Gaze, back: boolean, side: boolean) {
  p.oval(0, 0, 10, 8, ink)
  p.oval(0, 0, 9, 7, bark)
  p.oval(-4, -2, 4, 4, fur)
  if (back) {
    p.oval(-6, 0, 2, 2, brown)
    p.oval(7, 0, 2, 2, brown)
    p.line(-3, 0, 0, 3, fur)
    p.line(-2, 3, 1, 5, fur)
  }
  if (!back) {
    p.oval(side ? 6 : 0, 4, 6, 4, petal)
    for (const u of side ? [6] : [-4, 4]) {
      disc(p, u, 0, 4, ink, amber, bay, sky, ice)
      p.line(u - 1, 0, u, -1, white)
      p.rect(u, -2, 1, 1, white)
      if (f.blink) p.line(u - 2, 1, u + 2, 1, brown)
    }
    p.oval(side ? 10 : 0, 3, 2, 1, ink)
    p.rect(side ? 9 : -1, 5, 2, 1, wine)
  }
  tile(p, indigo, ink, [-10, -3], [-9, -8], [-4, -10], [5, -9], [9, -7], [10, -4])
  p.line(-8, -5, 8, -5, lilac)
  p.rect(-9, -4, 19, 1, navy)
  p.rect(-6, -8, 6, 1, mauve)
  p.oval(-7, -8, 2, 1, cream)
}
export function head(p: Pixel, who: Actor, f: Gaze) {
  const draw = { pip, awl, lumen, mole }[who]
  draw(p, f, f.angle === 'up', f.angle === 'right')
}
