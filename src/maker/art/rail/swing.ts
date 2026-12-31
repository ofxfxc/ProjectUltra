/** @file 车队的身体重心、前手和工具端点。换装不改变脚下的定位。 */
import { sw } from './ink.ts'
import type { Point } from './uniform.ts'
import type { Rider } from './gear.ts'
export type Key = [x: number, y: number, grip: Point, tip: Point, other: Point]
/** @brief 先退半步，手腕领起工具。倒数第二格蓄力，判定后才跨过中线。 */
const sweep: Key[] = [
  [0, 1, [9, 7], [25, 0], [7, 4]],
  [-2, 3, [6, 8], [22, 4], [10, 5]],
  [-3, 3, [-7, 7], [-23, 10], [9, 1]],
  [-5, 2, [-14, 4], [-29, 1], [10, 0]],
  [-6, 2, [-16, 1], [-30, -6], [8, 1]],
  [-6, 1, [-16, -4], [-27, -16], [6, 2]],
  [-5, 1, [-14, -6], [-24, -20], [7, 2]],
  [-3, -1, [-11, -9], [-17, -25], [9, 0]],
  [3, -3, [10, -11], [23, -22], [2, 6]],
  [7, -1, [20, -2], [36, -7], [0, 8]],
  [8, 2, [20, 3], [36, 6], [2, 9]],
  [6, 4, [18, 6], [32, 13], [2, 8]],
  [4, 3, [16, 7], [30, 13], [5, 9]],
  [2, 1, [13, 7], [29, 8], [7, 8]],
  [1, 0, [11, 7], [26, 3], [8, 6]],
]
const pulse = [0, 2, 4, 5, 3, 0, -1, -2]
export function swing(who: Rider, n: number): Key {
  const low = who === 'awl',
    hover = who === 'lumen'
  if (n < 4) {
    const k = [0, -1, 0, 1][n]
    if (hover) return [0, -3 + k, [9, 1 + k], [20, -6 + 2 * k], [9, 4]]
    return [0, Number(n === 2), [9, 6 + k], low ? [25, 5 + k] : [22, -5 + k], [8, 5]]
  }
  if (n < 19) {
    const [x, y, hand, tip, off] = sweep[n - 4]
    if (hover) {
      const u = n >= 12 && n <= 15 ? 4 : 0
      return [x - 1, y - 4, [hand[0], hand[1] - 2], [tip[0] + u, tip[1] - 2], off]
    }
    if (low && n < 12) return [x, y + 1, [hand[0], hand[1] + 2], [tip[0], tip[1] + 3], off]
    return sweep[n - 4]
  }
  if (n === 19) return [-2, 3, [12, 6], [15, -10], [9, 2]]
  if (n === 20 || n === 21) return [n === 20 ? -7 : -4, 2, [-13, 6], [-29, 5], [4, 1]]
  if (n === 22) return [-3, 6, [6, 12], [22, 12], [8, 10]]
  const j = (n - 23) % 8,
    k = sw[j]
  if (n < 31)
    return [
      j < 3 ? -2 : 1,
      (hover ? -3 : 0) - Math.floor(pulse[j] / 2),
      [13, -4 - pulse[j]],
      [22, -18 - pulse[j]],
      [11, 6 - k],
    ]
  if (n < 39) return [2, Math.max(0, k), [11, 4 - pulse[j]], [18, -11], [8, 6]]
  if (n < 43) return [1, 1, [9, k + 2], [0, 0], [12, 3 + k]]
  return [0, -[0, 3, 5, 3, 0, 1][n - 43], [13, -5 - k], [21, -19 - k], [-10, -7]]
}
