/** @file 抽取前后、落地物和存档点依靠各自的实例切换姿势，共用一张 48 像素图集。 */
import {
  type Pixel,
  sheet,
  box,
  disc,
  tile,
  at,
  swing,
  octave,
  ink,
  iris,
  wine,
  maroon,
  red,
  apricot,
  peach,
  bronze,
  ochre,
  gold,
  butter,
  light,
  white,
  pool,
  bay,
  jade,
  mint,
  ice,
  sky,
} from './ink.ts'
import { lucky } from './lucky.ts'

function dispenser(p: Pixel, open: boolean, i: number) {
  p.oval(24, 45, 17, 2, iris)
  box(p, 12, 33, 25, 13, ink, wine)
  box(p, 11, 22, 27, 21, ink, bronze)
  box(p, 13, 25, 23, 18, wine, red)
  p.rect(14, 26, 4, 15, apricot)
  p.rect(33, 26, 1, 15, maroon)
  disc(p, 24, 17, 14, ink, pool, sky, bay)
  disc(p, 23, 15, 9, jade)
  for (const [j, c] of [red, gold, maroon, jade, red, apricot].entries()) {
    const x = 17 + (j % 3) * 6 + (j > 2 ? 2 : 0),
      y = 15 + Math.floor(j / 3) * 6 + (j % 2 ? 2 : 0)
    if (open && j < 3) continue
    disc(p, x, y, 4, pool, c)
    p.rect(x - 2, y - 2, 3, 1, butter)
  }
  p.line(14, 15, 17, 10, ice)
  p.rect(18, 10, 3, 1, ice)
  p.rect(33, 15, 2, 6, mint)
  box(p, 15, 4, 19, 6, ink, maroon)
  p.rect(16, 5, 17, 2, red)
  p.rect(17, 8, 15, 1, gold)
  disc(p, 24, 4, 3, ink, gold, light)
  box(p, 10, 25, 29, 5, ink, wine)
  p.rect(12, 26, 25, 1, gold)
  p.rect(15, 28, 19, 1, apricot)
  box(p, 15, 33, 12, 9, wine, open ? ink : maroon)
  if (!open) {
    p.rect(16, 34, 10, 3, bronze)
    p.rect(16, 34, 10, 1, gold)
    if (i === 1 || i === 5) p.star(17, 12, 3, white)
  }
  disc(p, 31, 35, 5, ink, bronze, gold)
  if (open) p.rect(30, 32, 2, 6, butter)
  else p.rect(28, 34, 6, 2, butter)
}
function flask(p: Pixel, i: number) {
  p.oval(24, 44, 8, 2, iris)
  at(p, 24, 31 + swing[i], () => {
    box(p, -4, -10, 9, 6, ink, bronze)
    p.rect(-3, -9, 7, 1, peach)
    p.rect(-3, -7, 7, 1, ochre)
    box(p, -6, -5, 13, 14, ink, ice)
    p.rect(-5, 0, 11, 8, pool)
    p.rect(-4, -1, 9, 8, jade)
    p.rect(-4, -3, 4, 2, white)
    p.rect(-3, 0, 1, 6, light)
    p.rect(0, 1, 3, 3, mint)
    p.rect(-5, -6, 11, 1, ink)
    p.star(5, -2, 2, butter)
    if (i % 4 === 2) p.star(-9, -7, 2, white)
  })
}
function marker(p: Pixel, i: number) {
  p.oval(24, 45, 19, 2, iris)
  for (const x of [14, 31]) {
    box(p, x, 24, 5, 22, ink, bronze)
    p.rect(x + 1, 35, 3, 1, peach)
    box(p, x - 1, 41, 7, 4, ink, wine)
  }
  tile(p, maroon, ink, [5, 13], [30, 13], [30, 9], [44, 22], [30, 35], [30, 31], [5, 31])
  p.rect(7, 15, 23, 14, red)
  p.rect(7, 15, 23, 1, peach)
  p.rect(8, 17, 2, 2, wine)
  p.rect(8, 26, 2, 2, wine)
  for (let n = 0; n < 3; n++) {
    const x = 14 + n * 7,
      c = n === i % 3 ? white : butter
    for (let j = 0; j < 3; j++) {
      p.line(x + j, 18, x + 4 + j, 22, c)
      p.line(x + j, 26, x + 4 + j, 22, c)
    }
  }
}
export function fixtures() {
  const group = (idx: number) => octave.map((k) => k + idx * 8)
  return sheet(
    {
      w: 48,
      h: 48,
      columns: 8,
      count: 35,
      paint(p, i) {
        if (i < 8) lucky(p, i)
        else if (i < 24) dispenser(p, i >= 16, i % 8)
        else if (i < 32) flask(p, i % 8)
        else marker(p, i - 32)
      },
    },
    {
      idle: [octave, 6],
      machine: [group(1), 6],
      empty: [group(2), 6],
      tea: [group(3), 7],
      exit: [[32, 33, 34], 5],
    },
  )
}
