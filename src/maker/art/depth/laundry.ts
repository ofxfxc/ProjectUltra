/** @file 晒衣场。夹子跟晾衣绳走，衣摆和袖口跟风走。 */
import {
  at,
  background,
  facet,
  tile,
  pipe,
  orb,
  sill,
  ink,
  trench,
  blue,
  gulf,
  plum,
  wine,
  copper,
  peach,
  mist,
  foam,
  milk,
  gold,
  rust,
  rose,
  type Pixel,
} from './paint.ts'
import { aerial, evening } from './clouds.ts'

function tank(p: Pixel, x: number, y: number) {
  at(p, x, y, false, () => {
    for (let k = 0; k < 2; k++) {
      const a = k ? 11 : -11
      p.rect(a - 2, 16, 4, 29, trench)
      p.line(a, 19, -a, 44, trench)
      p.line(a + 1, 19, -a + 1, 44, trench)
    }
    p.rect(-16, -6, 33, 24, trench)
    p.rect(-14, -6, 11, 24, plum)
    facet(p, trench, [-20, -6], [0, -18], [20, -6])
    p.line(-19, -7, 0, -18, peach)
    p.rect(-17, -5, 35, 1, copper)
    p.rect(-17, 10, 35, 2, ink)
    p.rect(-17, 16, 35, 3, ink)
    p.rect(7, -15, 4, 10, trench)
    p.rect(-11, -4, 2, 12, rust)
    p.rect(-15, 1, 32, 1, ink)
    p.rect(-16, 12, 20, 1, rust)
  })
}
function garment(p: Pixel, x: number, y: number, n: number, id: number) {
  const b = n - 2
  at(p, x, y, false, () => {
    if (id === 0) {
      tile(
        p,
        foam,
        rust,
        [0, 0],
        [20, 0],
        [21 + b, 17],
        [24 + b, 28 + b],
        [12 + b, 27],
        [2 + b, 28 - b],
        [-1 + b, 15],
      )
      facet(p, '#f1c7be', [0, 1], [7, 6], [12 + b, 26], [3 + b, 27 - b])
      facet(p, '#ffc6a8', [17, 4], [20 + b, 13], [23 + b, 27 + b], [17 + b, 26])
      p.line(4 + b, 25 - b, 17 + b, 24, rose)
      p.line(2 + b, 23 - b, 17 + b, 22, peach)
      p.rect(3, 1, 14, 1, milk)
    } else if (id === 1) {
      tile(p, rose, wine, [0, 0], [6, 0], [7, 12], [12 + b, 14], [12 + b, 18], [b, 18], [b, 10])
      p.rect(1, 1, 5, 3, milk)
      p.rect(1, 6, 5, 1, gold)
      p.rect(9 + b, 15, 3, 3, milk)
    } else if (id === 2) {
      tile(
        p,
        mist,
        trench,
        [-2, 0],
        [2, -1],
        [6, 2],
        [11, -1],
        [16, 0],
        [22 + b, 7],
        [19 + b, 11],
        [14, 8],
        [16 + b, 23],
        [10 + b, 21],
        [b, 23],
        [-1, 8],
        [-6 + b, 11],
        [-9 + b, 6],
      )
      facet(p, '#6f9ac2', [0, 7], [1, 18], [9 + b, 21], [1 + b, 22])
      p.line(-7 + b, 5, -4 + b, 9, foam)
      p.line(20 + b, 6, 17 + b, 9, foam)
      p.star(7, 10, 3, foam)
    } else {
      tile(p, peach, rust, [0, 0], [12, 0], [15 + b, 14], [3 + b, 16])
      p.line(3 + b, 13, 13 + b, 12, milk)
    }
    for (const peg of [1, id === 0 ? 18 : id === 1 ? 4 : 11]) {
      p.rect(peg, -3, 2, 6, trench)
      p.rect(peg, -3, 1, 4, gold)
    }
  })
}
function lines(p: Pixel, x: number, y: number, n: number, flip = false) {
  at(p, x, y, flip, () => {
    let prev = 0
    const point = (i: number) => Math.round(9 * Math.sin((i / 139) * Math.PI) + i * 0.055)
    for (let i = 1; i < 140; i++) {
      const v = point(i)
      p.line(i - 1, prev, i, v, trench)
      prev = v
    }
    const row = flip
      ? [
          [11, 1],
          [48, 0],
          [76, 3],
          [109, 2],
        ]
      : [
          [11, 3],
          [39, 2],
          [70, 1],
          [85, 1],
          [110, 0],
        ]
    for (const [a, id] of row) {
      garment(p, a, point(a + 4), (a % 2 === 0) === flip ? 4 - n : n, id)
    }
  })
}
/** @brief 右侧保留一段未夹衣服的低绳。 */
export function laundry() {
  return background((p, n) => {
    evening(p, false, n)
    tank(p, 66, 56)
    aerial(p, 343, 49, true, n)
    lines(p, 17, 7, n)
    lines(p, 367, 10, n, true)
    for (const flip of [false, true])
      at(p, flip ? 383 : 0, 0, flip, () => {
        p.rect(0, 94, 192, 8, ink)
        p.rect(0, 92, 192, 2, copper)
        p.rect(0, 91, 192, 1, gold)
        for (let x = 5; x < 192; x += 16) p.rect(x, 95, 6, 2, blue)
        for (const x of [16, 156]) {
          pipe(p, x - 3, 9, 92)
          orb(p, x, 8, 4, trench, copper, peach, milk)
          for (let i = 0; i < 3; i++) p.rect(x - 4, 15 + i * 2, 10, 1, i === 1 ? gold : copper)
          p.rect(x - 7, 82, 16, 18, trench)
          p.rect(x - 7, 82, 15, 2, gulf)
          p.rect(x - 4, 83, 2, 12, gulf)
        }
      })
    p.line(157, 21, 187, 26, trench)
    p.line(187, 26, 226, 22, trench)
    p.rect(187, 22, 2, 7, rust)
    p.rect(187, 22, 1, 6, gold)
    sill(p)
  })
}
