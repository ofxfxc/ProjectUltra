/** @file 两座厅共用的绒幕与壁灯。幕头和帷幔分层，灯焰轻微晃动。 */
import {
  type Pixel,
  local,
  facet,
  disc,
  ink,
  coal,
  plum,
  wine,
  port,
  tango,
  tomato,
  brown,
  gold,
  butter,
  chalk,
} from './light.ts'

function lantern(p: Pixel, x: number, v: number, n: number) {
  local(p, x, v, false, () => {
    p.rect(-1, 0, 3, 33, ink)
    p.rect(0, 1, 1, 32, brown)
    for (let j = 0; j < 3; j++) {
      p.rect(-5 + j * 3, 11 - j * 4, 5, 12, ink)
      p.rect(-4 + j * 3, 12 - j * 4, 3, 10, gold)
      p.rect(-4 + j * 3, 12 - j * 4, 1, 9, butter)
    }
    for (let j = 0; j < 3; j++) {
      p.rect(-6 + j, 21 + j * 2, 13 - 2 * j, 2, ink)
      p.rect(-5 + j, 21 + j * 2, 10 - 2 * j, 1, brown)
    }
    disc(p, 0, 28, 2, ink, gold)
    p.star(0, 14, n === 4 ? 4 : 2, chalk)
  })
}
function velvet(p: Pixel, x: number, y: number, w: number, h: number) {
  p.rect(x, y, w, h, plum)
  for (let i = x; i + w / 10 < x + w; i += 9) {
    p.rect(i, y, 7, h, port)
    p.rect(i + 1, y, 4, h, wine)
    p.rect(i + 2, y, 1, h, tango)
    p.rect(i + 6, y, 2, h, ink)
  }
}
/** @brief 左右对称绘制的软帘。 */
function swag(p: Pixel, n: number) {
  p.rect(0, 0, 69, 108, ink)
  velvet(p, 0, 0, 52, 104)
  p.rect(9, 5, 28, 83, ink)
  p.rect(10, 6, 26, 81, brown)
  p.rect(11, 7, 24, 79, plum)
  for (let x = 12; x < 37; x += 4) p.rect(x, 9, 1, 75, port)
  for (const y of [11, 56]) {
    p.line(11, y + 13, 22, y, brown)
    p.line(22, y, 34, y + 13, brown)
    p.line(11, y + 13, 22, y + 26, brown)
    p.line(22, y + 26, 34, y + 13, brown)
  }
  lantern(p, 23, 32, n)
  p.rect(0, 86, 50, 18, ink)
  p.rect(0, 87, 50, 2, brown)
  p.rect(0, 90, 50, 3, port)
  for (let x = 0; x < 50; x += 6) p.rect(x, 94, 4, 12, plum)

  for (let i = 0; i < 7; i++) {
    const x = 41 + i * 7,
      u = 42 + i * 4
    facet(p, ink, [x, 0], [x + 11, 0], [u + 6, 71], [x + 6, 103], [x, 103], [u - 1, 71])
    facet(p, port, [x + 1, 0], [x + 9, 0], [u + 5, 70], [x + 5, 102], [x + 1, 102], [u, 70])
    facet(p, wine, [x + 2, 0], [x + 6, 0], [u + 3, 70], [x + 3, 102], [x + 1, 102], [u, 70])
    p.line(x + 2, 0, u, 68, i % 3 ? tango : tomato)
    p.line(u, 73, x + 1, 102, tango)
  }
  for (let y = 0; y < 6; y++) p.line(41, 64 + y, 68, 69 + y, [ink, brown, gold, butter, brown, ink][y])
  p.line(65, 72, 76, 89, gold)
  disc(p, 76, 89, 2, brown, gold)
  p.rect(74, 91, 5, 6, brown)
  p.rect(75, 92, 2, 5, gold)
  p.rect(74, 90, 5, 1, butter)
}
/** @brief 上沿的金线由一对错开的椭圆构成。 */
export function curtains(p: Pixel, n: number) {
  for (const mirror of [false, true]) local(p, mirror ? 383 : 0, 0, mirror, () => swag(p, n))
  for (let i = 0; i < 6; i++) {
    const x = i * 62 + 37
    for (let u = -36; u <= 36; u++) {
      const h = Math.round(10 * Math.sqrt(1 - (u / 37) ** 2)) + (i % 5 === 0 ? 12 : 3)
      p.rect(x + u, 0, 1, h + 4, ink)
      p.rect(x + u, 0, 1, h + 2, brown)
      p.rect(x + u, h, 1, 1, gold)
      p.rect(x + u, 0, 1, h, u % 3 ? port : wine)
      if (u % 4 < 2) p.rect(x + u, h - 3, 1, 1, tango)
    }
  }
  for (let x = 68; x < 350; x += 62) {
    const h = x === 68 || x === 316 ? 21 : 12
    p.rect(x, 5, 1, h, brown)
    disc(p, x, h + 6, 2, ink, gold)
    p.rect(x - 1, h + 8, 3, 5, brown)
    p.rect(x, h + 8, 1, 5, butter)
  }
  p.rect(0, 0, 384, 2, coal)
  p.rect(0, 104, 384, 4, ink)
  p.rect(0, 104, 384, 1, brown)
}
