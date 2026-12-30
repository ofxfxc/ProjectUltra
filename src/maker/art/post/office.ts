/** @file 夜邮局。对称铜皮屋顶、摆钟、分信格与窗口里的信封。四帧共用砖缝和屋瓦。 */
import { strip } from '../strip.ts'
import {
  type Pixel,
  tile,
  ink,
  night,
  plum,
  violet,
  blue,
  shade,
  paper,
  white,
  brick,
  red,
  pink,
  brass,
  gold,
  lemon,
  sienna,
} from '../iris/ink.ts'
const roof = '#264776',
  lip = '#387e96',
  glint = '#86d4c4',
  berry = '#75294e',
  wood = '#512947'

function bay(p: Pixel, x: number, n: number) {
  p.oval(x, 47, 11, 10, night)
  p.rect(x - 11, 47, 23, 20, night)
  p.oval(x, 47, 10, 9, brass)
  p.rect(x - 10, 47, 21, 19, brass)
  p.oval(x, 47, 9, 8, ink)
  p.rect(x - 9, 47, 19, 19, ink)
  p.oval(x, 47, 8, 7, n === 1 ? lemon : gold)
  p.rect(x - 8, 47, 17, 17, n === 2 ? '#ed9146' : '#f49b53')
  p.rect(x - 8, 47, 17, 2, lemon)
  p.rect(x - 8, 49, 17, 4, gold)
  for (const dx of [-4, 4]) {
    p.line(x + dx * 1.7, 43, x, 49, berry)
    p.rect(x + dx, 57, 1, 6, berry)
  }
  p.rect(x, 40, 1, 9, wood)
  p.rect(x - 9, 48, 19, 2, wood)
  p.rect(x - 1, 49, 2, 14, wood)
  for (let i = 0; i < 3; i++) {
    p.rect(x - 9, 55 + i * 4, 19, 1, berry)
    for (let j = 0; j < 4; j++)
      if ((x + i * 3 + j) % 4 === 1) {
        p.rect(x - 8 + j * 4 + (j > 1 ? 1 : 0), 53 + i * 4, 3, 2, paper)
        p.rect(x - 7 + j * 4 + (j > 1 ? 1 : 0), 53 + i * 4, 1, 1, pink)
      }
  }
  p.rect(x - 12, 65, 25, 3, ink)
  p.rect(x - 11, 65, 23, 1, shade)
  p.rect(x - 10, 66, 21, 1, violet)
  p.rect(x - 2, 36, 5, 2, wood)
  p.rect(x - 1, 36, 3, 2, gold)
}

function post(p: Pixel, x: number) {
  p.rect(x - 2, 36, 6, 35, ink)
  p.rect(x - 1, 36, 4, 34, wood)
  p.rect(x - 1, 37, 1, 31, brass)
  p.rect(x, 41, 1, 24, sienna)
  for (const y of [36, 39, 65, 69]) {
    p.rect(x - 3, y, 8, 3, ink)
    p.rect(x - 2, y, 6, 1, brass)
    p.rect(x - 2, y, 4, 1, gold)
    p.rect(x - 2, y + 1, 6, 1, sienna)
  }
}
function wing(p: Pixel, n: number) {
  p.rect(11, 29, 74, 44, ink)
  p.rect(12, 34, 75, 37, plum)
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 7; i++) {
      const x = 12 + i * 10 + (j % 2) * 5,
        y = 36 + j * 4
      p.rect(x, y, 9, 3, (j + i * 2) % 5 === 0 ? '#40305c' : '#362653')
      if ((i + j) % 3 === 0) p.rect(x + 1, y, 4, 1, '#564071')
    }
  p.rect(12, 68, 76, 4, night)
  p.rect(12, 68, 76, 1, violet)
  for (const x of [26, 51]) bay(p, x, (n + x) % 4)
  for (const x of [12, 64]) post(p, x)
  p.rect(10, 72, 73, 2, ink)
  p.rect(11, 72, 73, 1, blue)
  tile(p, night, ink, [4, 33], [16, 15], [95, 15], [95, 36], [4, 36])
  for (let row = 0; row < 4; row++) {
    const y = 16 + row * 4
    for (let x = 17 - row * 3; x < 83; x += 8) {
      const c = (x + row) % 3
      p.rect(x, y, 8, 3, c ? roof : blue)
      p.line(x - 1, y + 3, x + 6, y + 3, c ? lip : '#33658d')
      p.rect(x + 1, y + 1, 1, 2, night)
      if ((x + row * 3) % 7 === 3) p.rect(x - 1, y + 3, 4, 1, glint)
    }
  }
  p.rect(13, 15, 80, 1, lip)
  p.rect(14, 14, 80, 1, glint)
  p.rect(4, 33, 84, 2, brass)
  p.rect(4, 33, 83, 1, gold)
  p.rect(7, 35, 78, 2, wood)
  for (let i = 0; i < 12; i++) p.rect(9 + i * 6, 36, 2, 2, ink)
  for (let i = 0; i < 3; i++) p.line(4 - i, 33, 16 - i, 14, [sienna, gold, brass][i])
  p.rect(1, 29, 4, 5, ink)
  p.rect(2, 29, 2, 4, brass)
  p.star(3, 28, 2, lemon)
  p.line(69, 33, 69, 43, ink)
  p.oval(69, 46, 4, 5, ink)
  p.oval(69, 46, 3, 4, sienna)
  p.oval(69, 46, 2, 3, n === 1 ? paper : lemon)
  p.rect(66, 42, 7, 1, gold)
  p.rect(68, 50, 3, 1, gold)
}

function clock(p: Pixel, n: number) {
  const x = 96,
    y = 20
  for (const [i, color] of [ink, brass, gold, sienna, night, ink, lemon].entries())
    p.oval(x, y, 14 - i, 14 - i, color)
  p.oval(x, y, 7, 7, paper)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    p.rect(x + Math.sin(a) * 7, y - Math.cos(a) * 7, 1, 1, j % 3 ? brass : berry)
  }
  p.line(x, y, x - 4, y - 3, ink)
  p.line(x, y, x + 3, y - 5, ink)
  p.line(x, y, x + [4, 3, 2, 1][n], y + 5, red)
  p.oval(x, y, 1, 1, berry)
  p.star(x, 5, 4, gold)
  for (const dir of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const a = x + dir * (12 + k)
      const b = x + dir * (27 - 3 * k)
      tile(
        p,
        shade,
        ink,
        [a, y + 4 + k * 2],
        [b, y - 2 + 5 * k],
        [b - dir * 2, y + 3 + 4 * k],
        [a, y + 8 + k * 2],
      )
      p.line(a + dir, y + 4 + k * 2, b - dir, y - 1 + 5 * k, white)
    }
  }
}

function face(p: Pixel, n: number) {
  p.rect(73, 30, 46, 44, ink)
  p.rect(74, 31, 44, 42, plum)
  p.rect(78, 32, 36, 38, wood)
  p.rect(80, 37, 32, 32, ink)
  for (const x of [81, 97]) {
    p.rect(x, 38, 14, 30, berry)
    p.rect(x + 1, 39, 12, 28, brick)
    p.rect(x + 2, 40, 10, 16, ink)
    p.rect(x + 3, 41, 8, 14, lip)
    p.rect(x + 3, 41, 8, 11, roof)
    for (let i = 0; i < 3; i++) p.rect(x + 3, 44 + 4 * i, 8, 1, ink)
    p.rect(x + 6, 41, 1, 14, ink)
    p.rect(x + 2, 60, 10, 6, sienna)
    p.rect(x + 3, 60, 9, 5, red)
    p.rect(x + 3, 60, 9, 1, pink)
    p.rect(x + 3, 61, 9, 4, brick)
    p.rect(x + 13, 40, 1, 23, red)
  }
  for (const x of [91, 100]) p.oval(x, 58, 1, 1, gold)
  for (const x of [75, 116]) post(p, x)
  for (let i = 0; i < 3; i++) {
    p.rect(78 - 3 * i, 69 + 2 * i, 36 + i * 6, 2, ink)
    p.rect(79 - 3 * i, 69 + 2 * i, 34 + i * 6, 1, i === 0 ? shade : violet)
  }
  p.rect(71, 30, 50, 7, ink)
  p.rect(72, 31, 48, 4, berry)
  for (let i = 0; i < 14; i++) p.line(73 + i * 3, 34, 76 + i * 3, 31, i % 2 ? red : shade)
  p.rect(70, 35, 52, 1, brass)
  p.rect(71, 36, 50, 1, gold)
  clock(p, n)
}

export function office() {
  const paint = (p: Pixel, n: number) => {
    wing(p, n)
    p.c.save()
    p.c.translate(192, 0)
    p.c.scale(-1, 1)
    wing(p, (n + 2) % 4)
    p.c.restore()
    face(p, n)
  }
  return strip({ w: 192, h: 76, count: 4, paint }, { idle: [[0, 1, 2, 3], 3] })
}
