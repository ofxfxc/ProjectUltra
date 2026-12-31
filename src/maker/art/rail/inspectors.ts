/** @file 车上两位检票员。每张动作表都独立取样，发射、受伤和伙伴的结果可以另外改绑。 */
import { sheet, sw, at, type Pixel } from './ink.ts'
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
export function inspector(draw: (p: Pixel, c: Cue) => void) {
  return sheet(
    {
      w: 96,
      h: 80,
      columns: 8,
      count: 32,
      paint(p, n) {
        at(p, 48, 40, () => draw(p, cue(n)))
      },
    },
    opponentClips(),
  )
}
