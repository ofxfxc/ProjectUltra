/** @file 纸灯缩小到一张票的宽度，重画眼睛和挂穗，保留远景里的重要色块。 */
import {
  type Pixel,
  at,
  tile,
  facet,
  disc,
  sheet,
  octave,
  swing,
  ink,
  navy,
  blue,
  pool,
  bay,
  jade,
  mint,
  sky,
  ice,
  wine,
  red,
  peach,
  gold,
  butter,
  light,
  white,
} from './ink.ts'

/** @brief 以 64 × 56 画板为参照，可嵌到船舱里。 */
export function small(p: Pixel, k: number, state: number) {
  const flap = swing[k & 7]
  const open = state === 1 && k % 3 !== 1
  const grin = state === 2 || state === 3
  const dim = state === 3
  at(p, 32, 33 + flap, () => {
    at(p, 16, -3 - swing[(k + 2) & 7], () => {
      tile(
        p,
        blue,
        ink,
        [-6, 2],
        [-1, -2],
        [-3, -5],
        [-4, -12],
        [1, -10],
        [3, -7],
        [4, -4],
        [9, -6],
        [13, -4],
        [9, 0],
        [5, 1],
        [1, 4],
        [-6, 6],
      )
      facet(p, jade, [0, 0], [1, -3], [-2, -10], [1, -8], [3, -3], [8, -5], [11, -4], [6, 0])
      p.line(-2, -10, 2, -5, mint)
      p.line(5, -3, 10, -4, sky)
      p.line(-1, 0, 2, 3, gold)
      disc(p, 2, 2, 2, wine, gold, light)
    })
    p.oval(-7, 0, 17, 11, ink)
    p.oval(-7, 0, 16, 10, blue)
    p.oval(-7, -1, 16, 9, pool)
    p.oval(-7, -3, 15, 7, bay)
    p.oval(-8, -6, 12, 4, jade)
    p.oval(-10, -8, 7, 2, mint)
    p.oval(-13, -8, 3, 1, light)
    tile(
      p,
      ice,
      ink,
      [-23, 1],
      [-18, 4],
      [-7, 3],
      [5, 2],
      [12, 1],
      [6, 7],
      [-3, 11],
      [-13, 11],
      [-20, 8],
    )
    p.oval(-12, 6, 6, 2, white)
    p.line(-16, 7, -12, 10, sky)
    p.line(-12, 6, -7, 10, sky)
    p.line(-7, 6, -3, 9, sky)
    if (grin || k === 3) {
      p.line(-16, 0, -13, grin ? -2 : 1, ink)
      p.line(-13, grin ? -2 : 1, -10, 0, ink)
    } else {
      disc(p, -13, -1, 4, ink, gold, navy)
      p.rect(-15, -3, 2, 2, white)
      p.rect(-13, 0, 1, 1, mint)
    }
    p.rect(-10, 2, 3, 1, peach)
    if (open) {
      p.oval(-18, 4, 3, 2, ink)
      p.oval(-18, 5, 2, 1, red)
    } else p.line(-19, 4, -16, 3, ink)
    tile(p, red, ink, [-7, -10], [-3, -9], [3, 4], [0, 5])
    p.line(-6, -9, 1, 4, gold)
    tile(
      p,
      jade,
      ink,
      [0, 2],
      [5, 2],
      [10, 6 + flap],
      [14, 6 + flap],
      [11, 10 + flap],
      [4, 9 + flap],
      [0, 5],
    )
    p.line(3, 4, 9, 8 + flap, sky)
    disc(p, 1, 4, 2, wine, gold, light)
    for (const [x, y] of [
      [-20, -4],
      [-8, -5],
      [4, -4],
      [9, -2],
    ])
      p.star(x, y, 1, sky)
    p.line(-5, -10, -5, -17, ink)
    disc(p, -5, -15, 5, ink, wine, red, gold)
    p.rect(-8, -11, 7, 1, butter)
    p.rect(-7, -19, 5, 1, gold)
    p.star(-5, -15, dim ? 1 : 2 + Number(k === 2), light)
    p.line(-7, 11, -7 + flap, 18, wine)
    disc(p, -7 + flap, 16, 2, wine, gold, white)
    if (grin && !dim) {
      p.star(15, -15 - swing[k], 2, butter)
      p.star(-23, -12 + swing[k], 1 + Number(k % 3 === 1), mint)
    }
    if (dim) disc(p, -5, -15, 3, navy, pool, sky)
  })
}

export function pocket() {
  const row = (i: number) => octave.map((k) => k + i * 8)
  return sheet(
    {
      w: 64,
      h: 56,
      count: 32,
      columns: 8,
      paint(p, i) {
        small(p, i % 8, i >> 3)
      },
    },
    {
      idle: [octave, 7],
      talk: [row(1), 12],
      ready: [row(2), 8],
      dim: [row(3), 6],
      'face.smile': [row(2), 7],
      'face.smile.talk': [[16, 8, 17, 9, 18, 10, 20], 11],
    },
  )
}
