/** @file 车上两位检票员。每张动作表都独立取样，发射、受伤和伙伴的结果可以另外改绑。 */
import {
  tile,
  facet,
  ice,
  mint,
  sky,
  reef,
  blue,
  pine,
  white,
  sheet,
  sw,
  at,
  type Pixel,
} from './ink.ts'
import { opponentClips } from '../performance.ts'

export function cue(n: number) {
  const i = n & 7
  const hit = n >= 16 && n < 20,
    sleep = n >= 20 && n < 24,
    grin = n >= 24 && n < 28,
    alone = n >= 28 && n < 32
  const cast = n >= 8 && n < 16,
    shoot = cast && (i === 4 || i === 5),
    blink = n === 3 || n === 7 || n === 31
  const cry = shoot || n === 4 || n === 6 || n === 7
  const dx = cast ? [0, 1, 2, 5, -4, -3, -1, 0][i] : hit ? [6, 4, 2, 0][i] : 0
  const dy = cast ? [0, 1, 2, 4, -3, -2, -1, 0][i] : hit ? 3 : sleep || alone ? 4 + sw[i] : sw[i]
  return { n, i, dx, dy, hit, sleep, grin, alone, cast, shoot, blink, cry }
}
export type Cue = ReturnType<typeof cue>
/** @brief 战后静物。冰壳在人物前后分层，无需写进关卡逻辑。 */
export function glass(p: Pixel, draw: (p: Pixel, c: Cue) => void) {
  tile(
    p,
    pine,
    ice,
    [-37, -16],
    [-24, -34],
    [-3, -37],
    [24, -33],
    [35, -17],
    [39, 14],
    [31, 35],
    [10, 38],
    [-34, 35],
    [-39, 10],
  )
  facet(p, blue, [-35, -16], [-22, -32], [22, -32], [-35, 17])
  facet(p, reef, [20, -31], [31, -19], [37, 10], [18, 34], [-31, 32])
  draw(p, cue(17))
  for (const j of [-1, 1])
    at(
      p,
      0,
      0,
      () => {
        facet(p, sky, [23, -33], [34, -16], [38, 17], [29, 33], [18, 37], [31, 8])
        p.line(33, -14, 37, 12, ice)
        p.line(24, -30, 32, -16, white)
      },
      j < 0,
    )
  facet(p, mint, [-36, 28], [-8, 35], [31, 31], [22, 37], [-28, 36])
  p.line(-34, 13, 8, -32, ice)
  p.line(-33, 13, 8, -31, sky)
  p.line(-18, 8, 19, -32, white)
  p.line(0, 32, 35, -4, sky)
  p.star(-24, -22, 4, white)
  p.star(27, 13, 3, ice)
}
export function inspector(draw: (p: Pixel, c: Cue) => void) {
  return sheet(
    {
      w: 96,
      h: 80,
      columns: 11,
      count: 33,
      paint(p, n) {
        at(p, 48, 40, () => (n === 32 ? glass(p, draw) : draw(p, cue(n))))
      },
    },
    { ...opponentClips(), ice: [[32], 1] },
  )
}
