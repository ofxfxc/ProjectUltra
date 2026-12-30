/** @file 有折痕的摊篷。两家店共用撑架的比例，布帘和配色各自变化。 */
import {
  type Pixel,
  tile,
  box,
  at,
  swing,
  ink,
  night,
  iris,
  wine,
  maroon,
  red,
  scarlet,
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
  navy,
} from './ink.ts'
import { lamp } from './lights.ts'

function pillar(p: Pixel, x: number) {
  box(p, x - 4, 29, 9, 64, ink, wine)
  p.rect(x - 3, 36, 3, 54, maroon)
  p.rect(x - 3, 38, 1, 49, red)
  for (const y of [70, 86]) {
    box(p, x - 5, y, 11, 6, ink, bronze)
    p.rect(x - 4, y + 1, 9, 1, gold)
    p.rect(x - 3, y + 3, 1, 1, light)
    p.rect(x + 3, y + 3, 1, 1, ochre)
  }
}
export function frame(p: Pixel, cool: boolean) {
  p.oval(60, 92, 49, 3, night)
  p.oval(60, 92, 52, 2, iris)
  box(p, 17, 37, 87, 54, ink, bronze)
  box(p, 24, 40, 73, 43, wine, cool ? pool : scarlet)
  p.rect(29, 44, 62, 27, cool ? bay : apricot)
  p.rect(32, 48, 56, 23, cool ? jade : gold)
  for (const x of [20, 100]) pillar(p, x)
  for (const i of [0, 1])
    at(
      p,
      i ? 94 : 26,
      0,
      () => {
        for (let u = 0; u < 3; u++) {
          const x = u * 4
          p.rect(x, 37, 2, 35, maroon)
          p.rect(x + 1, 44, 1, 27, peach)
          p.rect(x + 2, 47, 2, 20, cool ? pool : bronze)
          p.rect(x + 2, 54, 2, 1, gold)
        }
        for (const yy of [48, 59]) {
          p.rect(0, yy, 14, 2, wine)
          p.rect(0, yy - 1, 14, 1, apricot)
        }
      },
      !!i,
    )
}

export function awning(p: Pixel, cool: boolean, n: number) {
  const base = cool ? pool : wine,
    cloth = cool ? bay : maroon,
    fold = cool ? jade : scarlet,
    shine = cool ? mint : apricot,
    glint = cool ? ice : butter
  for (const x of [13, 107]) {
    p.rect(x - 1, 18, 3, 39, ink)
    p.rect(x, 19, 1, 33, gold)
    lamp(p, x, 54 + swing[(n + x) % 8], n + x, cool)
    p.rect(x - 1, 13, 3, 5, bronze)
    p.oval(x, 15, 3, 3, ink)
    p.oval(x, 14, 2, 2, gold)
    p.rect(x, 13, 1, 1, light)
  }
  tile(p, cloth, ink, [4, 32], [21, 16], [99, 16], [116, 32], [116, 36], [4, 36])
  for (let i = 0; i < 9; i++) {
    const a = 21 + 8.7 * i,
      b = 6 + 12 * i
    tile(p, i % 2 ? fold : cloth, base, [a, 17], [a + 8, 17], [b + 12, 32], [b, 32])
    p.line(a + 2, 18, b + 2, 30, shine)
    p.line(a + 3, 18, b + 3, 30, fold)
  }
  box(p, 16, 14, 89, 5, ink, base)
  p.rect(18, 15, 85, 1, glint)
  box(p, 3, 30, 114, 6, ink, base)
  p.rect(5, 31, 110, 1, glint)
  p.rect(7, 33, 106, 1, shine)
  for (let j = 0; j < 7; j++) {
    const u = j * 15 + 8,
      dy = swing[(n + j) % 8]
    const main = j % 2 ? cloth : base
    tile(p, main, ink, [u, 35], [u + 14, 35], [u + 14, 42 + dy], [u + 7, 45 + dy], [u, 43 + dy])
    p.line(u + 1, 41 + dy, u + 7, 43 + dy, shine)
    p.line(u + 7, 43 + dy, u + 13, 40 + dy, shine)
    p.rect(u + 2, 36, 10, 1, fold)
    if (j !== 3) p.star(u + 7, 39, 1, glint)
  }
  for (const x of [7, 113]) {
    p.rect(x - 2, 30, 4, 4, gold)
    p.rect(x - 1, 31, 2, 2, white)
  }
}

export function counter(p: Pixel, cool: boolean) {
  const base = cool ? navy : wine,
    cloth = cool ? pool : maroon,
    edge = cool ? jade : red,
    gloss = cool ? ice : peach
  box(p, 25, 73, 71, 19, ink, base)
  for (let i = 26; i < 94; i += 5) {
    p.rect(i, 77, 3, 14, bronze)
    p.rect(i, 77, 1, 12, ochre)
  }
  box(p, 29, 73, 63, 15, ink, cloth)
  p.rect(31, 75, 59, 11, base)
  for (let j = 32; j < 87; j += 7) {
    p.oval(j + 3, 85, 4, 3, edge)
    p.oval(j + 3, 86, 3, 3, cloth)
    p.rect(j + 3, 85, 1, 1, gloss)
    p.rect(j + 3, 77, 1, 1, gloss)
  }
  for (let j = 0; j < 2; j++)
    at(
      p,
      j ? 105 : 15,
      0,
      () => {
        p.rect(6, 76, 5, 5, ink)
        p.rect(7, 75, 3, 5, bronze)
        p.rect(8, 76, 1, 2, gold)
      },
      !!j,
    )
  box(p, 14, 69, 93, 8, ink, wine)
  p.rect(16, 70, 89, 4, ochre)
  p.rect(16, 70, 89, 2, peach)
  p.rect(19, 70, 82, 1, light)
  p.rect(18, 74, 85, 1, bronze)
}
