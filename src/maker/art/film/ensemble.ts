/** @file 四个演员共用的动作时钟。站姿、呼吸、开口与挨打都由实际重绘的关节和表情组成。 */
import { type Pixel, sheet, local, ice, aqua, gold, blush, chalk } from './light.ts'

export interface Pose {
  phase: number
  breath: number
  blink: boolean
  speak: number
  draw: number
  hit: number
  tired: number
  ready: number
}
const beats = [0, 1, 2, 3, 4, 5, 6, 7]
export function player(size: number, body: (p: Pixel, pose: Pose) => void) {
  const middle = size / 2
  return sheet(
    {
      w: size,
      h: size,
      columns: 6,
      count: 24,
      rim: true,
      paint(p, i) {
        const phase = i % 4
        const breath = [0, -1, -2, -1][phase]
        const speak = i >= 4 && i < 8 ? [1, 3, 2, 4][phase] : 0
        const draw = i >= 8 && i < 16 ? [-1, -2, -3, -3, 5, 3, 2, 1][i - 8] : 0
        const hit = i >= 16 && i < 19 ? [3, 2, 1][phase] : 0
        const tired = i === 19 ? 1 : i === 20 ? 2 : 0
        const ready = i >= 21 ? i - 20 : 0
        const blink = i === 3 || i === 6 || !!tired || !!hit
        local(p, middle, size - 3, false, () => {
          body(p, { phase, breath, blink, speak, draw, hit, tired, ready })
          if (hit) {
            p.star(-middle + 8, -middle - 4 * hit, hit + 1, blush)
            p.star(-middle + 20, -middle + 6 - hit, hit, ice)
            p.star(20, -middle - 17, hit, chalk)
          }
          if (ready) {
            p.star(-middle + 8 + 3 * ready, -middle - 4 * ready, ready, gold)
            p.star(middle - 8, -middle + 7 - 3 * ready, 4 - ready, aqua)
          }
        })
      },
    },
    {
      idle: [[0, 1, 2, 1, 0, 1, 2, 3], 6],
      talk: [[4, 5, 6, 7, 0, 5], 10],
      speak: [[4, 5, 6, 7, 0, 5], 9],
      cast: [beats.map((n) => 8 + n), 13, false, { 4: 'flash' }],
      'cast.prepare': [[8, 9, 10], 12, false],
      'cast.hold': [[11], 6, false],
      'cast.release': [[12, 13], 16, false],
      'cast.recover': [[14, 15], 10, false],
      volley: [[9, 10, 11, 12, 13, 14, 15], 16, false, { 3: 'flash' }],
      bow: [[1, 8, 9, 10, 9, 8, 1], 10, false, { 3: 'nod' }],
      hurt: [[16, 17, 16, 17, 18, 18, 0], 22, false],
      defeated: [[16, 17, 18, 19, 20], 9, false],
      tired: [[19, 20, 19, 19], 4],
      ready: [[21, 22, 23, 22, 21, 0], 6],
      alone: [[20, 19, 19, 3, 0, 19], 4],
      alert: [[10, 9, 11, 10], 5],
      frozen: [[17], 1],
      pacified: [[18, 19, 20], 6, false],
      spared: [[21, 22, 23, 22, 23], 9, false],
    },
  )
}
