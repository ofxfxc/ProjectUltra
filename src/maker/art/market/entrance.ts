/** @file 两位摊主共用入场、待机、交谈和轮转出招的节拍。每位演员自己定义各部位轨迹。 */
import { opponentClips } from '../performance.ts'
import { sheet, swing, at, type Pixel } from './ink.ts'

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
    opponentClips(),
  )
}
