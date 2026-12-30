/** @file 邮航结束后，现场留下的帽子、冰雕和印戳。仅根据各自的结局选择绘法。 */
import { facet, Pixel } from '../../kit/art/pixel.ts'
import {
  gold,
  ink,
  mint,
  navy,
  orange,
  paper,
  pink,
  red,
  sky,
  steel,
  tock,
  white,
  cap,
} from './figures.ts'

function frost(p: Pixel, w: number, h: number, frame: number) {
  facet(
    p,
    '#3898f7aa',
    [-w, 0],
    [-w + 2, -h + 8],
    [-w + 9, -h],
    [w - 8, -h + 2],
    [w - 1, -h + 9],
    [w, 0],
  )
  facet(p, '#aaffff70', [-w + 2, 0], [-w + 2, -h + 8], [0, -h + 6], [w - 8, -h + 2])
  p.line(-w, 0, -w + 2, -h + 8, sky)
  p.line(-w + 2, -h + 8, -w + 9, -h, white)
  p.line(-w + 9, -h, w - 8, -h + 2, sky)
  p.line(w - 8, -h + 2, w - 1, -h + 9, white)
  p.line(w - 1, -h + 9, w, 0, mint)
  p.line(-w, 0, w, 0, steel)
  p.line(-w + 4, -h + 11, -w + 4, -h + 20, white)
  p.line(-w + 8, -h + 5, -3, -h + 6, paper)
  p.line(2, -6, w - 4, -19, '#c4efffc9')
  p.line(4, -5, w - 4, -16, '#c4efff75')
  p.star(-w + 3, -h + 8, frame > 2 ? 2 : 1, white)
  p.star(w - 1, -4, frame > 2 ? 1 : 2, white)
}
function sleep(p: Pixel, k: number, y: number) {
  p.line(10, y - k + 1, 14, y - k + 1, sky)
  p.line(14, y - k + 1, 10, y - k + 5, sky)
  p.line(10, y - k + 5, 14, y - k + 5, sky)
}
function handle(p: Pixel, k: number) {
  p.rect(-4, -17 - k, 9, 11 + k, ink)
  p.rect(-3, -17 - k, 7, 11 + k, red)
  p.rect(-2, -17 - k, 2, 11 + k, pink)
  p.oval(0, -18 - k, 9, 6, ink)
  p.oval(0, -18 - k, 8, 5, red)
  p.oval(-2, -20 - k, 5, 2, pink)
  p.rect(-5, -21 - k, 3, 1, paper)
  p.rect(-4, -14 - k, 9, 2, orange)
  p.rect(-3, -14 - k, 7, 1, gold)
}

/** @brief 用房间的标记驱动地图动作。离开或存档后不依赖已释放的敌人。 */
export function attendant(p: Pixel, result: string, k: number, blink: boolean, bob: number) {
  if (result === 'defeated') {
    p.oval(0, -1, 15, 3, ink)
    p.line(2, -2, 17, -8, white)
    p.line(4, -2, 17, -6, sky)
    p.c.translate(-4, -2)
    cap(p, 0)
    return
  }
  const asleep = result === 'pacified',
    cold = result === 'frozen'
  tock(p, cold || asleep || blink, cold ? 0 : bob, asleep && bob > 0)
  if (cold) frost(p, 20, 46, k)
  if (asleep) sleep(p, k, -40)
}

/** @brief 动态实例携带自己的可序列化结果。 */
export function impression(p: Pixel, result: string, k: number, blink: boolean) {
  const broken = result === 'defeated'
  const cold = result === 'frozen',
    asleep = result === 'pacified'
  p.oval(0, 0, 15, 3, ink)
  p.oval(0, -1, 13, 2, red)
  if (broken) {
    p.c.save()
    p.c.translate(2, -6)
    p.c.rotate(0.78)
    handle(p, 0)
    p.c.restore()
  } else handle(p, cold ? 0 : Math.floor(k / 2))
  p.rect(-11, -6, 23, 6, ink)
  p.rect(-10, -5, 21, 4, red)
  p.rect(-10, -3, 21, 1, pink)
  p.rect(-8, -5, 17, 1, gold)
  if (broken) {
    p.line(-3, -6, 0, -3, ink)
    p.line(0, -3, -2, -1, ink)
    p.rect(-16, -4, 3, 2, pink)
    return
  }
  p.oval(0, -10, 10, 6, navy)
  p.oval(0, -10, 9, 5, orange)
  p.oval(0, -10, 8, 4, ink)
  for (const sign of [-1, 1])
    p.rect(3 * sign - 1, asleep || blink ? -9 : -12, 2, asleep || blink ? 1 : 4, mint)
  if (cold) frost(p, 15, 30, k)
  if (asleep) sleep(p, k, -28)
}
