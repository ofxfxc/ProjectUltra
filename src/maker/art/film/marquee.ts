/** @file 星星电影院最后一场的招牌。灯泡分八组向前跑，正中的星偶尔短路。 */
import {
  type Pixel,
  local,
  disc,
  ink,
  coal,
  port,
  navy,
  plum,
  dust,
  gold,
  butter,
  brown,
  tango,
  tomato,
  chalk,
  wine,
  facet,
} from './light.ts'
const letters = [
  [14, 17, 17, 31, 17, 17, 17],
  [15, 16, 16, 14, 1, 1, 30],
  [31, 4, 4, 4, 4, 4, 4],
  [31, 16, 16, 30, 16, 16, 31],
  [30, 17, 17, 30, 20, 18, 17],
]
function name(p: Pixel, u: number, v: number, color: string) {
  for (const [k, rows] of letters.entries())
    for (const [y, row] of rows.entries())
      for (let x = 0; x < 5; x++) if (row & (16 >> x)) p.rect(u + k * 20 + x * 3, v + y * 3, 3, 3, color)
}
function gleam(p: Pixel, n: number) {
  for (const side of [-1, 1])
    for (const sign of [-1, 1]) {
      const x = 192,
        y = 19
      facet(
        p,
        n === 5 ? brown : gold,
        [x, y + sign * 17],
        [x + 4 * side, y + sign * 4],
        [x + side * 19, y],
        [x, y],
      )
      facet(
        p,
        n === 5 ? port : butter,
        [x, y + sign * 13],
        [x + 2 * side, y + sign * 2],
        [x + side * 13, y],
        [x, y],
      )
    }
  p.star(192, 19, n === 5 ? 1 : 5, chalk)
}
export function marquee(p: Pixel, n: number) {
  p.rect(112, 0, 160, 73, ink)
  p.rect(116, 0, 152, 70, port)
  for (let x = 119; x < 268; x += 6) p.rect(x, 0, 2, 67, plum)
  for (const flip of [false, true])
    local(p, 192, 0, flip, () => {
      p.rect(6, 5, 58, 15, ink)
      p.rect(10, 7, 61, 2, brown)
      for (let i = 0; i < 4; i++) {
        p.rect(14 + i * 6, 10 + i * 3, 53 - i * 6, 1, i % 2 ? tomato : tango)
        p.rect(16 + i * 6, 11 + i * 3, 47 - i * 6, 1, wine)
      }
    })
  disc(p, 192, 19, 18, ink, brown, butter, port, plum)
  gleam(p, n)
  p.rect(84, 26, 217, 40, ink)
  p.rect(87, 27, 211, 36, wine)
  p.rect(89, 28, 207, 32, tomato)
  p.rect(90, 29, 205, 30, port)
  for (let k = 0; k < 48; k++) {
    for (const [y, direction] of [
      [30, 1],
      [57, -1],
    ]) {
      const lit = (k + direction * n + 80) % 8 < 5
      p.rect(97 + k * 4, y, 2, 2, lit ? butter : brown)
      if (lit) p.rect(97 + k * 4, y, 1, 1, chalk)
    }
  }
  p.rect(93, 33, 199, 23, ink)
  p.rect(106, 33, 173, 23, plum)
  for (let v = 0; v < 5; v++) p.rect(108, 35 + 4 * v, 169, 1, dust)
  for (const mirror of [false, true])
    local(p, 192, 0, mirror, () => {
      for (let i = 0; i < 5; i++) {
        p.rect(53 + 3 * Math.abs(2 - i), 36 + i * 4, 30 - 6 * Math.abs(2 - i), 2, tango)
        p.rect(
          54 + 3 * Math.abs(2 - i),
          36 + i * 4,
          26 - 6 * Math.abs(2 - i),
          1,
          i === 2 ? butter : tomato,
        )
      }
      p.star(91, 44, n % 4 === 1 ? 3 : 2, gold)
    })
  name(p, 146, 35, coal)
  name(p, 145, 34, n === 5 ? gold : chalk)
  p.rect(84, 62, 217, 1, gold)
  p.rect(88, 63, 209, 3, ink)
  p.rect(93, 65, 199, 3, brown)
  p.rect(96, 66, 193, 1, butter)
  p.rect(99, 68, 187, 2, navy)
}
