/** @file 一根落在地上的通话线与晴天预报。回应前后看得见同一个插头。 */
import {
  sheet,
  at,
  tile,
  ink,
  blue,
  rim,
  peach,
  copper,
  gold,
  milk,
  foam,
  wine,
  red,
  gulf,
  orb,
  rose,
} from './paint.ts'
import { shade, snow, indigo } from './feathers.ts'

/** @brief 收线后铜插头仍闪烁。 */
export function cord() {
  return sheet(
    {
      w: 40,
      h: 40,
      count: 5,
      paint(p, i) {
        at(p, 19, 34, false, () => {
          p.oval(0, 0, 18, 3, ink)
          for (let j = 0; j < 5; j++) {
            const x = -11 + j * 4,
              y = -2 - Math.round(Math.sin(j) * 2)
            for (let k = 0; k < 3; k++) {
              const a = x + k
              p.line(a, y - 6, a - 2, y, k === 1 ? rose : ink)
              p.line(a - 2, y, a + 3, y + 2, k === 1 ? red : ink)
              p.line(a + 3, y + 2, a + 5, y - 5, k === 1 ? copper : ink)
              p.line(a + 5, y - 5, a + 4, y - 7, k === 1 ? peach : ink)
            }
          }
          for (let j = 0; j < 5; j++) {
            const x = -11 + j * 4,
              y = -2 - Math.round(Math.sin(j) * 2)
            p.line(x, y - 7, x - 2, y, rose)
            p.line(x - 2, y, x + 3, y + 2, red)
            p.line(x + 3, y + 2, x + 5, y - 6, copper)
            p.line(x + 5, y - 6, x + 4, y - 7, peach)
          }
          for (let k = 0; k < 3; k++) {
            p.line(11 + k, -5, 15 + k, -12, k === 1 ? rose : ink)
            p.line(15 + k, -12, 11 + k, -18, k === 1 ? red : ink)
            p.line(11 + k, -18, 4 + k, -18, k === 1 ? red : ink)
          }
          p.rect(-6, -22, 15, 8, ink)
          p.rect(-14, -20, 8, 4, ink)
          p.rect(-13, -19, 8, 2, gold)
          p.rect(-11, -19, 1, 2, copper)
          p.rect(-5, -21, 11, 6, blue)
          p.rect(-5, -21, 2, 6, peach)
          p.rect(-5, -21, 2, 2, milk)
          p.rect(-2, -20, 6, 1, rim)
          for (let j = 0; j < 3; j++) p.rect(1 + j * 2, -17, 1, 3, ink)
          if (i === 2) p.star(-13, -19, 3, gold)
          if (i === 1 || i === 3) p.star(-13, -19, 1, milk)
        })
      },
    },
    { idle: [[0, 0, 1, 2, 3, 4, 4, 4], 5] },
  )
}
export function fold() {
  return sheet(
    {
      w: 42,
      h: 42,
      count: 5,
      paint(p, i) {
        at(p, 21, 33, false, () => {
          p.oval(0, 2, 17, 3, ink)
          tile(p, shade, ink, [-18, -9], [6, -13 - i], [18, -4], [0, 2], [-7, 0])
          tile(p, snow, ink, [-18, -10], [6, -16 - i], [16, -6], [-5, -2])
          p.line(-12, -9, 1, -13 - i, indigo)
          p.line(-9, -8, 1, -11 - i, gulf)
          p.line(-8, -6, 0, -8 - i, blue)
          orb(p, 7, -10 - Math.floor(i / 2), 2, gold, milk)
          tile(p, red, wine, [-10, -5], [-7, -10], [6, -3], [13, -2], [12, 1], [-3, -2])
          p.rect(5, -4, 2, 1, foam)
        })
      },
    },
    { idle: [[0, 1, 2, 3, 4, 2, 1, 0], 6] },
  )
}

/** @brief 夹着一线阳光的木夹。 */
export function clip() {
  return sheet(
    {
      w: 40,
      h: 40,
      count: 5,
      paint(p, i) {
        p.oval(20, 36, 11, 2, ink)
        p.rect(17, 18, 6, 18, ink)
        p.rect(19, 18, 2, 18, rim)
        for (const mirrored of [false, true])
          at(p, 20, 29, mirrored, () => {
            const swing = i === 2 ? 1 : 0
            tile(p, copper, ink, [3, -18], [8, -19], [6, -10], [3, -2], [4, 2], [1, 3], [0, -6])
            p.line(4, -16, 2, -7, milk)
            p.line(5, -16, 3, -7, peach)
            p.rect(4, -3, 1, 2, gold)
            p.line(1, -16, 3 + swing, -20, gold)
          })
        orb(p, 20, 23, 3, ink, rim, milk)
        p.star(20, 9, 2 + (i % 2), i === 2 ? foam : gold)
      },
    },
    { idle: [[0, 0, 1, 2, 3, 4, 4, 0], 5] },
  )
}
