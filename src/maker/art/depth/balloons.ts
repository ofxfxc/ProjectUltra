/** @file 放球台。两只探空气球系在同一根缆绳上，一只随风摆向左，另一只落后半拍。 */
import {
  at,
  background,
  tile,
  orb,
  pipe,
  sill,
  ink,
  trench,
  gulf,
  plum,
  wine,
  copper,
  peach,
  cyan,
  mist,
  foam,
  milk,
  gold,
  rust,
  rose,
  type Pixel,
} from './paint.ts'
import { aerial, evening } from './clouds.ts'
import { panel, gauge } from './instruments.ts'

function balloon(p: Pixel, x: number, y: number, n: number, small = false) {
  const top = y + 2 - n,
    center = x + n
  p.line(center, top + 13, x - 8, 94, trench)
  at(p, center, top, false, () => {
    const edge = small ? gulf : wine,
      color = small ? mist : milk
    const r = small ? 12 : 17
    p.oval(0, 0, r, r + 1, ink)
    p.oval(0, 0, r - 1, r, edge)
    p.oval(0, -1, r - 2, r - 1, small ? cyan : rose)
    p.oval(-2, -3, r - 4, r - 4, color)
    p.oval(-1, -2, r - 8, r - 3, small ? cyan : peach)
    p.oval(-2, -5, r - 9, r - 9, color)
    p.line(-r + 4, 2, -5, r - 2, edge)
    p.line(r - 4, 2, 4, r - 2, edge)
    p.oval(-5, -7, 2, 3, foam)
    p.rect(-3, r, 7, 4, ink)
    p.rect(-2, r + 1, 5, 1, copper)
    p.rect(-1, r + 2, 2, 1, gold)
    p.line(-3, r + 3, -5, r + 10, ink)
    p.line(3, r + 3, 3, r + 10, ink)
    p.rect(-6, r + 10, 11, 8, ink)
    p.rect(-5, r + 11, 8, 4, gulf)
    p.rect(-4, r + 12, 4, 2, n === 2 ? milk : gold)
  })
}

function vane(p: Pixel, n: number) {
  at(p, 195, 0, false, () => {
    pipe(p, -5, 31, 70)
    p.rect(-2, 10, 3, 22, trench)
    p.rect(-1, 9, 1, 20, copper)
    orb(p, -1, 8, 3, ink, peach, milk)
    const tip = -44 + n
    tile(
      p,
      gold,
      rust,
      [tip, 22],
      [tip + 14, 16],
      [tip + 10, 21],
      [24, 21],
      [32, 15],
      [45, 15],
      [38, 22],
      [45, 29],
      [32, 29],
      [24, 24],
      [tip + 10, 24],
      [tip + 14, 29],
    )
    p.line(tip + 6, 22, 26, 22, milk)
    for (let i = 0; i < 3; i++) p.line(28 + i * 4, 21, 33 + i * 4, 16, rust)
    orb(p, -1, 22, 5, ink, copper, gold, rust, milk)
    p.rect(-28, 38, 54, 2, ink)
    p.rect(-26, 38, 23, 1, copper)
    for (const r of [false, true])
      at(p, -1, 0, r, () => {
        p.rect(20, 35, 2, 8, ink)
        p.rect(23, 34, 1, 10, ink)
        p.rect(25, 34, 1, 3, milk)
      })
    panel(p, -37, 60, 72, 41)
    for (let i = 0; i < 7; i++) {
      p.rect(-33, 66 + i * 4, 62, 1, gulf)
      p.rect(-32, 67 + i * 4, 62, 1, ink)
    }
    gauge(p, -1, 70, 26, n * 0.06 - 1.16)
  })
}
export function balloons() {
  return background((p, n) => {
    evening(p, true, n)
    aerial(p, 66, 46, true, n)
    aerial(p, 352, 48, false, n)
    balloon(p, 298, 28, n)
    balloon(p, 255, 47, 4 - n, true)
    for (let i = 0; i < 2; i++)
      at(p, i ? 383 : 0, 0, !!i, () => {
        pipe(p, 9, 0, 100)
        for (let x = 28; x < 190; x += 24) {
          p.rect(x, 87, 4, 15, trench)
          p.rect(x - 1, 86, 6, 2, copper)
          p.rect(x, 87, 4, 1, peach)
        }
        p.rect(0, 89, 192, 2, trench)
        p.rect(0, 91, 192, 1, copper)
        p.rect(0, 97, 192, 3, ink)
        p.rect(0, 12, 18, 6, ink)
        p.line(18, 14, 67, 0, trench)
        p.line(17, 17, 89, 0, plum)
      })
    vane(p, n)
    sill(p)
  })
}
