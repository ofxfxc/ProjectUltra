/** @file 观测廊。带航灯的鲸从两根梁之间探头，舷窗边保留读得清的暗轮廓。 */
import {
  at,
  background,
  pipe,
  facet,
  sill,
  ink,
  trench,
  blue,
  rim,
  gulf,
  copper,
  peach,
  cyan,
  mist,
  foam,
  milk,
  gold,
  type Pixel,
} from './paint.ts'
import { ocean, skyline, shoal } from './ocean.ts'
import { whale } from './whale.ts'

function bracket(p: Pixel, x: number, right: boolean) {
  at(p, x, 0, right, () => {
    facet(p, trench, [0, 0], [51, 0], [33, 6], [17, 20], [12, 37], [0, 52])
    facet(p, ink, [0, 0], [40, 0], [29, 4], [12, 20], [6, 32], [0, 40])
    p.line(18, 20, 34, 6, rim)
    p.line(20, 19, 35, 6, cyan)
    p.rect(4, 0, 7, 100, ink)
    pipe(p, 2, 2, 97, 7)
    facet(p, ink, [6, 90], [14, 82], [19, 93], [33, 100], [0, 100])
    p.line(14, 82, 20, 92, rim)
    p.line(19, 92, 33, 99, gulf)
    p.rect(11, 31, 2, 60, trench)
    p.rect(11, 39, 1, 27, cyan)
    p.rect(10, 48, 3, 8, foam)
    p.rect(11, 48, 1, 8, mist)
  })
}
export function gallery() {
  return background((p, n) => {
    ocean(p, n)
    skyline(p)
    shoal(p, 67, 32, n, true)
    shoal(p, 285, 55, n)
    whale(p, 107, 28, n)
    for (let i = 0; i < 2; i++) {
      at(p, i ? 383 : 0, 0, !!i, () => {
        for (const x of [35, 69]) {
          p.line(x + 6, 0, x, 8, mist)
          p.line(x + 6, 1, x, 9, cyan)
        }
        p.rect(0, 0, 18, 103, ink)
        pipe(p, 9, 0, 97)
        bracket(p, 17, false)
        bracket(p, 82, false)
        bracket(p, 81, true)
        at(p, 67, 0, false, () => {
          p.rect(0, 77, 31, 23, ink)
          p.rect(0, 75, 31, 2, rim)
          p.rect(2, 77, 28, 1, gulf)
          p.rect(3, 80, 25, 16, blue)
          p.rect(4, 81, 22, 14, trench)
          for (let k = 0; k < 3; k++) {
            p.rect(6, 83 + k * 4, 18, 2, ink)
            p.rect(6, 83 + k * 4, 9 + n + k * 2, 1, k === 2 ? peach : mist)
          }
        })
      })
    }
    p.rect(0, 0, 384, 3, ink)
    p.rect(13, 3, 358, 1, trench)
    p.rect(136, 4, 110, 1, cyan)
    for (let x = 25; x < 380; x += 33) {
      p.rect(x, 91, 4, 11, trench)
      p.rect(x, 91, 1, 9, rim)
      p.rect(x, 89, 5, 3, ink)
      p.rect(x + 1, 89, 3, 1, gold)
    }
    p.rect(16, 88, 352, 2, ink)
    p.rect(16, 87, 352, 1, copper)
    for (let i = 0; i < 3; i++) p.rect(145 + i * 33 + n, 87, 15, 1, milk)
    sill(p, true)
  })
}
