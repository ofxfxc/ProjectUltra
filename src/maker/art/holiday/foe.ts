/** @file 敌人的动作表。目标选择、蓄势、发射、退场及搭档离场都有独立时钟。 */
import { type Pixel, sheet, at, tick, ice, lamp, gold } from './ink.ts'
export type EnemyBeat = {
  frame: number
  lift: number
  narrow: boolean
  mouth: number
  reach: number
  hit: number
  rest: number
  offer: number
  alone: number
}
export function foeActor(draw: (p: Pixel, a: EnemyBeat) => void) {
  return sheet(
    {
      w: 96,
      h: 96,
      columns: 8,
      count: 32,
      rim: true,
      paint(p, n) {
        const j = n % 4
        const a: EnemyBeat = {
          frame: n % 8,
          lift: [0, -2, -3, -1][j],
          narrow: n === 3 || n === 6 || (n >= 16 && n < 24) || n === 28,
          mouth: n >= 4 && n < 8 ? [2, 5, 1, 4][j] : 0,
          reach: n >= 8 && n < 16 ? [2, 5, 7, 8, -8, -6, -4, -1][n - 8] : 0,
          hit: n >= 16 && n < 20 ? [6, 4, 3, 1][j] : 0,
          rest: n >= 20 && n < 24 ? [4, 7, 8, 6][j] : 0,
          offer: n >= 24 && n < 28 ? j + 1 : 0,
          alone: n >= 28 ? j + 1 : 0,
        }
        at(p, 48, 49, () => {
          draw(p, a)
          if (a.hit) {
            p.star(-37, -14 - a.hit, (a.hit / 2) | 0, ice)
            p.star(-25, -7, (a.hit / 2) | 0, lamp)
          }
          if (a.offer) {
            p.star(-35, -14 - a.offer * 3, a.offer, gold)
            p.star(27, 14 - a.offer * 5, 5 - a.offer, lamp)
          }
        })
      },
    },
    {
      idle: [[0, 1, 2, 1, 0, 1, 2, 3], 6],
      talk: [[4, 5, 6, 7, 5, 6, 0], 11],
      speak: [[4, 5, 6, 7], 10],
      alert: [[1, 8, 9, 10, 9], 7],
      bow: [[2, 1, 8, 9, 20, 9, 8, 1], 12, false, { 4: 'nod' }],
      cast: [tick.map((i) => i + 8), 13, false, { 4: 'strike' }],
      'cast.prepare': [[8, 9, 10], 11, false],
      'cast.hold': [[11], 6, false],
      'cast.release': [[12, 13], 16, false],
      'cast.recover': [[14, 15], 11, false],
      volley: [[10, 11, 12, 13, 14, 15], 15, false, { 2: 'strike' }],
      hurt: [[16, 17, 16, 18, 17, 19, 0], 22, false],
      defeated: [[16, 17, 18, 19, 21, 22], 9, false],
      tired: [[20, 21, 22, 23], 5],
      ready: [[24, 25, 26, 27, 26, 25], 7],
      alone: [[28, 29, 30, 31, 30, 29], 5],
      frozen: [[17], 1],
      pacified: [[18, 19, 20, 21, 22], 8, false],
      spared: [[24, 25, 26, 27], 8, false],
    },
  )
}
