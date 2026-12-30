/** @file 鲸灯的纸面与竹骨。背部光点随呼吸轮流透光，鳃纹沿下颌向尾柄收拢。 */
import {
  type Pixel,
  at,
  disc,
  facet,
  tile,
  ink,
  blue,
  navy,
  sky,
  ice,
  azure,
  pool,
  bay,
  jade,
  mint,
  maroon,
  red,
  peach,
  gold,
  butter,
  light,
  white,
} from './ink.ts'

/** @brief 纸面上悬垂的扇形花纹。 */
function scallop(p: Pixel, x: number, y: number, flash: boolean) {
  at(p, x, y, () => {
    for (const [i, c] of [pool, flash ? jade : bay, flash ? mint : jade].entries()) {
      p.line(-4, i, 0, i + 2, c)
      p.line(0, 2 + i, 4, i, c)
    }
    p.rect(-1, 0, 3, 1, flash ? butter : sky)
  })
}

function ribs(p: Pixel, k: number) {
  const z = k === 4 || k === 5
  for (const [x, y, h, col] of [
    [-53, -14, 10, bay],
    [-43, -19, 13, azure],
    [-28, -22, 21, blue],
    [-12, -21, 20, blue],
    [4, -16, 15, bay],
    [16, -11, 11, bay],
  ] as const) {
    p.line(x, y, x - 3, y + 5, col)
    p.line(x - 3, y + 5, x - 4, y + h, col)
    p.line(x - 1, y, x - 4, y + 5, z ? jade : bay)
  }
  for (const [x, y] of [
    [-49, -13],
    [-40, -16],
    [-31, -17],
    [-22, -17],
    [-13, -15],
    [-4, -14],
    [5, -11],
    [14, -8],
    [23, -6],
    [31, -7],
    [-28, -11],
    [-19, -11],
    [-10, -9],
    [-1, -8],
    [8, -5],
    [17, -3],
  ])
    scallop(p, x, y, (x + k) % 4 === 0)
  for (const [x, y] of [
    [-56, -5],
    [-52, -9],
    [-31, -7],
    [-22, -3],
    [-16, -5],
    [-10, 0],
    [5, 1],
    [18, 2],
    [27, -2],
  ]) {
    const bright = (x + 2 * k) % 5 === 0
    p.star(x, y, bright ? 2 : 1, bright ? white : mint)
  }
}

export function lantern(p: Pixel, k: number) {
  tile(
    p,
    navy,
    ink,
    [-65, 3],
    [-63, -6],
    [-59, -13],
    [-52, -19],
    [-43, -23],
    [-33, -25],
    [-16, -25],
    [0, -21],
    [14, -15],
    [26, -10],
    [33, -9],
    [33, 1],
    [22, 9],
    [7, 16],
    [-10, 22],
    [-24, 24],
    [-42, 21],
    [-53, 17],
    [-62, 10],
  )
  facet(
    p,
    blue,
    [-64, 2],
    [-62, -6],
    [-58, -13],
    [-52, -18],
    [-41, -23],
    [-17, -24],
    [0, -20],
    [24, -9],
    [34, -8],
    [32, 0],
    [21, 6],
    [-10, 14],
    [-43, 13],
    [-61, 7],
  )
  facet(
    p,
    pool,
    [-63, 0],
    [-61, -6],
    [-58, -13],
    [-50, -18],
    [-41, -22],
    [-20, -24],
    [2, -18],
    [26, -9],
    [35, -7],
    [31, -2],
    [13, 0],
    [-17, -2],
    [-44, -6],
    [-51, -5],
  )
  facet(
    p,
    bay,
    [-59, -9],
    [-53, -16],
    [-43, -21],
    [-32, -24],
    [-17, -24],
    [0, -20],
    [17, -12],
    [30, -8],
    [21, -7],
    [5, -11],
    [-24, -16],
    [-44, -14],
  )
  facet(
    p,
    jade,
    [-58, -11],
    [-52, -18],
    [-41, -22],
    [-30, -24],
    [-18, -24],
    [-3, -21],
    [11, -15],
    [4, -16],
    [-27, -20],
    [-45, -18],
  )
  p.line(-61, -8, -58, -13, mint)
  p.line(-58, -13, -50, -18, ice)
  p.line(-50, -18, -41, -22, ice)
  p.line(-41, -22, -29, -24, white)
  p.line(-29, -24, -16, -24, ice)
  p.line(-16, -24, -2, -20, mint)
  p.line(-2, -20, 12, -14, sky)
  p.line(12, -14, 24, -10, jade)
  p.line(24, -10, 30, -9, ice)
  ribs(p, k)
}

/** @brief 嘴形和明暗各自控制，失去光亮时仍保留脸的轮廓。 */
export function jaw(p: Pixel, open: number, flash: boolean) {
  const y = 5 + open
  tile(
    p,
    sky,
    navy,
    [-64, 2],
    [-57, 6],
    [-42, 7],
    [-30, 6],
    [-19, 7],
    [-6, 10],
    [11, 8],
    [22, 6],
    [30, 3],
    [20, 11],
    [11, 15],
    [-8, 22],
    [-24, 24],
    [-42, 21],
    [-53, 17],
    [-62, 10],
  )
  facet(
    p,
    ice,
    [-61, 4],
    [-40, 7],
    [-31, 7],
    [-15, 8],
    [0, 11],
    [10, 11],
    [0, 17],
    [-19, 22],
    [-36, 21],
    [-50, 16],
    [-60, 10],
  )
  facet(p, light, [-59, 8], [-42, 7], [-32, 7], [-18, 9], [-28, 12], [-48, 13])
  for (const [x, v, d] of [
    [-55, 14, 5],
    [-48, 18, 9],
    [-39, 21, 13],
    [-30, 22, 15],
    [-21, 22, 16],
    [-12, 21, 17],
    [-3, 19, 16],
  ]) {
    p.line(x, 10, x + Math.round(d * 0.4), v - 3, sky)
    p.line(x + Math.round(d * 0.4), v - 3, x + d, v, sky)
  }
  if (flash) p.line(-40, 19, -25, 22, white)
  if (open) {
    tile(p, ink, ink, [-63, 2], [-56, 5], [-48, 4], [-39, 3], [-45, y + 1], [-54, y + 2], [-60, y + 1])
    facet(p, maroon, [-60, 5], [-53, 7], [-43, 5], [-48, y], [-57, y])
    p.oval(-52, y, 6, 1, red)
    p.line(-58, y, -56, y - 1, peach)
  } else {
    p.line(-64, 2, -57, 6, navy)
    p.line(-57, 6, -49, 6, navy)
    p.line(-49, 6, -43, 3, navy)
    p.line(-43, 3, -44, 1, navy)
    p.line(-48, 5, -44, 3, gold)
    p.line(-63, 2, -57, 5, mint)
    p.line(-57, 5, -50, 5, sky)
  }
}

export function pupil(p: Pixel, mood: 'hurt' | 'happy' | 'asleep' | 'look' | 'lit', k: number) {
  const high = mood === 'lit'
  if (mood === 'look' || high) {
    p.oval(0, 0, 7, 7, pool)
    p.oval(0, 1, 7, 6, navy)
    disc(p, 0, 0, 6, ink, butter, high ? gold : peach)
    p.oval(-1, -1, 4, 4, ink)
    p.oval(-1, 1, 4, 3, ink)
    p.oval(-1, 3, 2, 1, high ? red : azure)
    disc(p, -2, -2, 1, white)
    if (high) p.star(0, 1, 3, light)
    else p.rect(1, 1, 2, 1, white)
    p.line(-6, -4, -3, -6, ink)
    p.line(2, -6, 7, -4, ink)
    p.line(6, -3, 9, -6, navy)
    if (k === 0) p.rect(5, 4, 1, 1, white)
  } else {
    const s = mood === 'asleep' ? -1 : 1
    for (let i = 0; i < 3; i++) {
      const y = -s + i
      p.line(-6, y + 3 * s, -2, y, ink)
      p.line(-2, y, 2, y, ink)
      p.line(2, y, 6, y + 3 * s, ink)
    }
    p.line(5, 2 * s, 8, 0, navy)
    if (mood === 'hurt') disc(p, 5, 5 + (k % 2), 2, sky, ice, white)
  }
  for (const x of [5, 8, 11]) p.line(x, 5, x + 1, 3, x === 8 ? butter : peach)
}
