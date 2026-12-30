/** @file 两位摊主共用入场、待机、交谈和轮转出招的节拍。每位演员自己定义各部位轨迹。 */
import { sheet, octave, swing, at, type Pixel } from './ink.ts'

/** @brief 演员动作上的拍号。关节、道具和表情独立取样。 */
export function beat(n: number) {
  const k = n % 8
  const recoil = n >= 16 && n < 20
  const rest = n >= 20 && n < 24
  const smile = n >= 24 && n < 28
  const down = n >= 28
  const cast = n >= 8 && n < 16
  const bite = cast && (k === 4 || k === 5)
  const rise = cast ? [0, 1, 3, 4, -4, -3, -2, -1][k] : rest ? 4 : recoil ? 2 : down ? 3 : swing[k]
  const lean = recoil ? [5, 3, 2, 0][k] : cast ? [0, 1, 2, 3, -3, -3, -1, 0][k] : 0
  const wink = rest || smile || recoil || n === 3 || n === 31
  const speak = bite || (n >= 4 && n < 8 && n !== 6)
  return { n, k, lean, rise, rest, recoil, smile, down, cast, bite, wink, speak }
}
export type Beat = ReturnType<typeof beat>

/** @brief 画板居中，底部留出落影。发射、伤害、获救、同伴离场均可独立改绑。 */
export function vendor(draw: (p: Pixel, time: Beat) => void) {
  return sheet(
    {
      w: 88,
      h: 72,
      columns: 8,
      count: 32,
      paint(p, n) {
        at(p, 44, 36, () => draw(p, beat(n)))
      },
    },
    {
      idle: [[0, 1, 2, 1, 0, 1, 2, 1, 3, 0, 1], 6],
      walk: [[0, 1, 2, 1], 10],
      talk: [[4, 5, 6, 4, 7, 6], 11],
      speak: [[4, 5, 6, 7], 11],
      alert: [[1, 8, 10, 9, 8, 1], 8],
      bow: [[1, 8, 9, 10, 20, 21, 9, 8, 0], 12, false, { 4: 'nod' }],
      cast: [octave.map((i) => i + 8), 12, false, { 4: 'strike' }],
      'cast.prepare': [[8, 9, 10], 12, false],
      'cast.hold': [[11], 8, false],
      'cast.release': [[12, 13], 14, false, { 0: 'strike' }],
      'cast.recover': [[14, 15], 12, false],
      volley: [[9, 10, 11, 12, 13, 14, 15], 19, false, { 3: 'strike' }],
      hurt: [[16, 17, 16, 18, 17, 19, 0], 20, false],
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
