/** @file 三位影院员工的说话近景。喙、扬声器和镜片使用同一组表情信号。 */
import {
  type Pixel,
  local,
  disc,
  facet,
  tile,
  wheel,
  ink,
  navy,
  coal,
  denim,
  fog,
  ice,
  chalk,
  brown,
  port,
  wine,
  tango,
  tomato,
  blush,
  gold,
  butter,
  lake,
  pool,
  aqua,
} from './light.ts'
import { type CloseUp, closeUp, eye, mouth } from './portrait.ts'

function brass(p: Pixel, x: number, y: number, r: number) {
  disc(p, x, y, r, ink, gold, brown, port, ink, coal)
  p.rect(x - 2, y - r + 1, 5, 1, butter)
  p.rect(x + 4, y + r - 4, 1, 2, tomato)
}

function usher(p: Pixel, a: CloseUp) {
  const lift = 2 + a.tilt
  tile(p, navy, ink, [10, 43], [12, 37], [23, 32], [36, 35], [43, 42], [43, 43])
  tile(p, ice, ink, [19, 31], [30, 28], [32, 38], [21, 42], [15, 36])
  p.line(16, 38, 22, 42, gold)
  p.line(34, 37, 27, 43, butter)
  for (const j of [0, 1]) p.rect(21 + j * 3, 38, 3, 3, tango)
  local(p, 0, lift, false, () => {
    for (let i = 0; i < 3; i++) {
      const y = 14 + i * 5
      tile(p, ice, ink, [26, y], [42 - i * 2, y - 1], [36 - i, y + 5], [26, y + 6])
    }
    disc(p, 25, 20, 13, ink, ice, ice, chalk)
    facet(p, chalk, [14, 18], [32, 17], [30, 28], [19, 29], [14, 24])
    const open = a.mouth + (a.mood === 'shock' ? 1 : 0)
    tile(p, brown, ink, [16, 21], [3, 25 + open], [18, 30 + open], [23, 26 + open])
    facet(p, tomato, [8, 25 + open], [16, 24 + open], [19, 28 + open])
    tile(p, gold, ink, [17, 17], [8, 20], [1, 25], [13, 24], [21, 25], [23, 21])
    p.line(5, 23, 15, 19, butter)
    p.rect(11, 22, 2, 1, brown)
    brass(p, 24, 19, 8)
    eye(p, 24, 20, a, false, aqua, true)
    p.line(30, 23, 35, 29, brown)
    p.rect(34, 27, 1, 2, gold)
    p.line(21, 27, 23, 28, ink)
    tile(p, denim, ink, [11, 10], [14, 5], [23, 1], [32, 3], [38, 6], [35, 13], [26, 12], [15, 14])
    facet(p, fog, [15, 7], [21, 3], [27, 3], [20, 5])
    p.rect(13, 9, 22, 3, wine)
    p.line(13, 9, 34, 8, tango)
    p.line(12, 12, 34, 11, gold)
    tile(p, navy, ink, [5, 14], [12, 11], [27, 11], [19, 15], [8, 16])
    p.line(8, 15, 17, 14, fog)
    disc(p, 17, 8, 4, ink, brown, gold)
    p.star(17, 8, 2, chalk)
  })
}
export function usherFace() {
  return closeUp(usher)
}

function receiver(p: Pixel, a: CloseUp) {
  const high = a.tilt
  local(p, 0, high, false, () => {
    tile(
      p,
      brown,
      ink,
      [8, 10],
      [25, 8],
      [38, 14],
      [41, 20],
      [38, 28],
      [27, 31],
      [27, 24],
      [34, 22],
      [32, 17],
      [14, 23],
    )
    p.line(19, 9, 33, 13, gold)
    for (let i = 0; i < 5; i++) p.oval(14, 13, 13 - i, 10 - i, [ink, gold, butter, brown, port][i])
    for (const [x, y] of [
      [6, 11],
      [8, 16],
      [13, 7],
      [11, 18],
      [18, 7],
      [21, 16],
    ])
      p.line(x, y, 16, 13, brown)
    disc(p, 16, 13, 4, ink, navy)
    disc(p, 15, 13, 2, lake, a.mouth ? aqua : pool)
    p.star(6, 6, 2, chalk)
  })
  p.oval(22, 28, 19, 5, ink)
  p.oval(22, 28, 17, 4, ice)
  p.oval(22, 27, 13, 3, ink)
  p.rect(19, 22, 3, 7, ink)
  p.rect(20, 22, 1, 6, gold)
  for (const x of [11, 31]) {
    const y = (x === 11 ? 23 : 21) + (a.blink ? 2 : high)
    p.rect(x - 2, y, 6, 11, ink)
    p.rect(x, y, 2, 11, tomato)
    disc(p, x, y, 8, ink, wine, tango, tomato, coal)
    eye(p, x, y, a, x === 11, aqua, true)
    p.rect(x - 2, y - 6, 3, 1, blush)
  }
  p.rect(4, 30, 36, 14, ink)
  p.rect(5, 31, 34, 13, lake)
  p.rect(6, 32, 32, 12, navy)
  p.rect(7, 34, 29, 9, ink)
  for (let i = 0; i < 7; i++) {
    const n =
      a.mouth === 0 ? (a.mood === 'smile' ? Math.abs(3 - i) + 1 : 1) : 1 + ((i * 5 + a.mouth * 2) % 7)
    p.rect(9 + i * 4, 41 - n, 3, n, i > 4 ? gold : aqua)
  }
  for (const x of [0, 36]) {
    p.oval(x + 4, 37, 3, 5, ink)
    p.oval(x + 4, 37, 2, 4, tango)
    p.rect(x + 3, 34, 2, 2, blush)
  }
}
export function crabFace() {
  return closeUp(receiver)
}

function projection(p: Pixel, a: CloseUp) {
  tile(p, port, ink, [4, 43], [13, 35], [31, 35], [41, 43])
  p.line(8, 42, 13, 40, gold)
  p.line(36, 42, 30, 39, ice)
  local(p, 0, a.tilt, false, () => {
    for (const x of [11, 32]) wheel(p, x, 13, 10, a.mouth, x > 20)
    tile(
      p,
      ice,
      ink,
      [6, 17],
      [11, 11],
      [23, 9],
      [32, 10],
      [38, 17],
      [35, 29],
      [27, 37],
      [19, 39],
      [11, 34],
      [7, 29],
    )
    facet(p, chalk, [8, 17], [14, 12], [23, 11], [28, 15], [24, 26], [19, 37], [9, 30])
    facet(p, fog, [26, 12], [33, 13], [37, 18], [34, 29], [27, 35], [29, 25])
    tile(p, lake, ink, [7, 18], [32, 13], [37, 18], [34, 22], [8, 25])
    p.line(7, 21, 32, 16, aqua)
    brass(p, 13, 23, 9)
    disc(p, 13, 23, 5, lake, pool, ink)
    if (a.blink || a.mood === 'smile') p.line(11, 23, 15, 23, butter)
    else disc(p, 13, 23, a.mood === 'shock' ? 4 : 2, a.mood === 'angry' ? tomato : aqua, chalk)
    disc(p, 29, 20, 6, ink, coal)
    eye(p, 29, 20, a, false, gold, true)
    p.line(28, 26, 26, 29, pool)
    p.line(29, 26, 27, 29, lake)
    mouth(p, 21, 32, a)
    p.rect(16, 8, 12, 3, port)
    p.line(14, 9, 30, 7, ink)
    p.line(19, 9, 26, 8, gold)
    p.rect(21, 9, 2, 1, chalk)
  })
}
export function operatorFace() {
  return closeUp(projection)
}
