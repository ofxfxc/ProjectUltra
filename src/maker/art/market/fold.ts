/** @file 把票根折成船，两道孔和红印留在舷侧。乘客、纸船与波纹以不同频率起伏。 */
import {
  type Pixel,
  at,
  tile,
  facet,
  disc,
  ink,
  sheet,
  swing,
  octave,
  pool,
  jade,
  mint,
  sky,
  ice,
  white,
  wine,
  scarlet,
  red,
  peach,
  bronze,
  gold,
  butter,
  light,
} from './ink.ts'
import { small } from './pocket.ts'

function launch(p: Pixel, k: number, aboard: boolean) {
  const v = swing[k]
  at(p, 44, 45 + v, () => {
    tile(p, peach, ink, [-37, -5 - v], [-15, -9], [4, -20], [15, -11], [35, -5 + v], [24, 6], [-22, 8])
    facet(p, bronze, [-33, -4 - v], [-15, -6], [0, -2], [18, -8], [35, -5 + v], [17, 7], [-10, 7])
    p.line(-19, -8, 2, -19, light)
    p.line(5, -18, 18, -9, gold)
    if (aboard) at(p, -32, -51, () => small(p, (k + 6) & 7, 2))
    tile(
      p,
      peach,
      ink,
      [-38, -7 - v],
      [-12, -2],
      [2, -3],
      [5, -13],
      [14, -4],
      [36, -7 + v],
      [20, 9],
      [-18, 10],
    )
    facet(p, butter, [-35, -6 - v], [-2, 0], [17, 8], [-16, 9])
    facet(p, light, [-33, -5 - v], [-8, -1], [5, 5], [-18, 7])
    tile(p, white, bronze, [2, -3], [5, -12], [12, -4], [4, -2])
    p.line(5, -10, 5, -5, sky)
    facet(p, white, [-7, 0], [33, -6 + v], [19, 8], [6, 8])
    p.line(-5, 1, 15, 8, peach)
    p.line(6, 0, 26, -3, scarlet)
    p.line(4, -1, 27, -4, red)
    for (const x of [-18, -13]) disc(p, x, 3, 2, peach, wine)
    disc(p, 16, 2, 4, wine, scarlet, red)
    p.star(16, 2, 2, butter)
    for (const [i, x] of [-35, -20, -6, 11, 23].entries()) {
      const j = swing[(k + i) & 7]
      p.rect(x + j, 9 + j, 14, 1, pool)
      p.rect(x + j + 2, 9 + j, 9, 1, jade)
      p.rect(x + j + 4, 9 + j, 4, 1, i % 2 ? mint : ice)
    }
  })
}
export function boat() {
  return sheet(
    {
      w: 88,
      h: 64,
      count: 16,
      columns: 4,
      paint(p, n) {
        launch(p, n % 8, n >= 8)
      },
    },
    { idle: [octave, 7], passenger: [octave.map((i) => i + 8), 7] },
  )
}
