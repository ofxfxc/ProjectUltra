/** @file 空港标题画面。使用与游戏相同的钟楼，留出标题和继续按钮的位置。 */
import { Projection } from '../../engine/index.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import { Harbor } from './landscape.ts'
import { gull } from './figures.ts'

const lens = new Projection({
  x: 547,
  y: 194,
  z: 112,
  cx: 476,
  cy: 207,
  yaw: 0.156,
  tilt: 1.32,
  zoom: 1.26,
  perspective: 1 / 1152,
})
let harbor: Harbor | undefined

/** @brief 海风拨动分针，纸鸥沿光束掠过港湾。 */
export function tideCover(c: Ink, time: number) {
  harbor ??= new Harbor()
  c.save()
  harbor.begin(c, lens, time, { lit: true, rung: false, open: true })
  harbor.finish(c, time, true, -1.25 + 0.048 * Math.floor(time * 3.5), 0)
  c.translate(434 + Math.round(Math.cos(time * 0.68) * 31), 94 + Math.round(Math.sin(time * 2.6) * 8))
  c.scale(3, 3)
  gull(new Pixel(c), Math.sin(time * 4.9) * 0.7)
  c.restore()
}
