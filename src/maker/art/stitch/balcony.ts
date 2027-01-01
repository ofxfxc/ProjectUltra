/** @file 针线铺天台。栏杆是单独的折面，瓦面内缘和脚下的通道对齐。 */
import { type Pixel, k, sheet, box, disc, seam, tile, at, random, thread, sway, loop } from './ink.ts'
import { arch } from './atelier.ts'
import { gas } from './glow.ts'

export function terrace(p: Pixel) {
  const r = random(129)
  p.rect(0, 124, 384, 92, k.black)
  for (let y = 126; y < 214; y += 9)
    for (let i = 0; i < 16; i++) {
      const x = i * 24
      box(p, x, y, 24, 9, '#21152e', ['#392543', '#462846', '#45254a', '#31223e'][Math.floor(r() * 4)])
      p.rect(x + 1, y + 1, 21, 1, '#593456')
      p.rect(x + 3 + r() * 8, y + 1, 6, 1, '#734266')
      p.rect(x + 1, y + 3, 2, 4, '#553362')
      p.rect(x + 18, y + 4, 3, 1, k.port)
    }
  for (const j of [0, 1])
    at(
      p,
      j ? 383 : 0,
      0,
      () => {
        p.rect(0, 124, 21, 92, k.ink)
        p.rect(19, 124, 2, 92, k.grape)
        p.rect(14, 124, 3, 92, k.slate)
        for (const y of [128, 158, 186]) {
          box(p, 11, y, 11, 9, k.black, k.slate)
          p.rect(13, y + 1, 7, 1, k.iris)
          disc(p, 16, y + 4, 2, k.ink, k.rust, k.honey)
        }
      },
      !!j,
    )
  p.rect(0, 201, 384, 15, k.ink)
  p.rect(15, 201, 354, 1, k.grape)
  for (let i = 0; i < 16; i++) {
    const u = i * 24
    p.rect(u + 1, 203, 22, 3, k.night)
    p.rect(u + 1, 203, 20, 1, k.slate)
    p.rect(u + 2, 207, 18, 8, k.navy)
  }
  p.c.light(233, 120, 103, 81, [12, 21, 44])
  p.c.light(45, 138, 61, 67, [32, 10, -4])
  p.c.light(316, 151, 62, 40, [24, 20, 6])
}
export function rail(p: Pixel) {
  const { ink, iron, grape, slate, night, honey } = k
  p.rect(0, 28, 384, 10, ink)
  for (let x = 8; x < 380; x += 12) {
    p.rect(x - 1, 9, 4, 20, ink)
    p.rect(x, 9, 1, 19, slate)
  }
  p.rect(0, 8, 384, 5, ink)
  p.rect(0, 8, 384, 1, iron)
  p.rect(0, 30, 384, 1, grape)
  p.rect(0, 32, 384, 4, night)
  for (let x = 12; x <= 372; x += 36) {
    box(p, x - 4, 4, 9, 30, k.black, slate)
    p.rect(x - 2, 6, 3, 26, ink)
    box(p, x - 6, 28, 13, 9, k.black, night)
    p.rect(x - 5, 29, 11, 1, grape)
    p.rect(x - 3, 31, 4, 2, slate)
    disc(p, x, 5, 5, ink, k.rind, k.ochre, honey, k.sand)
  }
}
export function hatch(p: Pixel) {
  const { ink, night, slate, grape } = k
  tile(p, night, ink, [4, 26], [43, 2], [86, 28], [86, 114], [4, 114])
  p.rect(8, 35, 75, 80, slate)
  for (let y = 36; y < 108; y += 8) p.rect(8, y, 75, 7, night)
  for (let j = 0; j < 2; j++)
    at(
      p,
      j ? 89 : 0,
      0,
      () => {
        p.rect(7, 35, 5, 80, ink)
        p.rect(8, 39, 2, 76, grape)
        tile(p, slate, ink, [0, 26], [44, 0], [45, 11], [0, 37])
        p.line(1, 28, 43, 3, grape)
        seam(p, [2, 31], [43, 7], k.iris)
        p.line(4, 34, 42, 12, ink)
        for (let x = 5; x < 41; x += 6) p.rect(x, 31 - Math.floor(x * 0.6), 1, 4, k.night)
      },
      !!j,
    )
  disc(p, 44, 17, 9, ink, k.rind, k.honey, slate, night)
  p.star(44, 17, 4, k.sand)
  arch(p, 45, 111)
  gas(p, 9, 43, 0, false)
  p.c.light(9, 56, 43, 54, [37, 11, 0])
}
export function lighthouse(p: Pixel, i: number) {
  const w = sway[i & 7],
    lit = i >= 8
  const { ink, night, slate, grape, lavender, honey } = k
  p.oval(0, 72, 26, 3, k.black)
  box(p, -24, 60, 49, 13, k.black, night)
  p.rect(-22, 61, 44, 1, grape)
  box(p, -19, 54, 39, 10, ink, slate)
  for (const x of [-14, 14]) {
    box(p, x - 4, 18, 9, 44, ink, slate)
    p.rect(x - 3, 20, 2, 37, grape)
    box(p, x - 5, 49, 11, 5, ink, k.rind)
    p.rect(x - 3, 50, 6, 1, honey)
    disc(p, x, 22, 7, ink, k.rust, honey, k.bark, k.grape)
  }
  p.rect(-15, 26, 31, 20, k.ink)
  for (let y = 0; y < 6; y++) p.rect(-14, 28 + y * 3, 29, 2, y % 2 ? k.plum : k.rose)
  seam(p, [-15, 30], [14, 40], k.peach, i)
  seam(p, [-14, 40], [13, 29], k.honey, i)
  thread(p, [16, 40], [29, 46], [18, 62], k.rose)
  disc(p, 0, 54, 11, ink, k.rind, honey, k.rust, k.ink)
  p.star(0, 54, 6, lit ? k.jade : k.peach)
  p.star(0, 54, lit ? 4 : 2, lit ? k.ice : k.bone)
  for (const j of [-1, 1]) {
    p.line(j * 13, 23, 0, 10, k.ochre)
    p.line(j * 13, 25, 0, 12, honey)
  }
  disc(p, 0, 11, 5, ink, slate, lit ? k.mint : lavender)
  if (lit) {
    p.star(0, 12 + w, 9, k.bone)
    p.star(0, 12 + w, 6, k.paper)
    p.star(-25, 33 - w, 3, k.mint)
    p.star(19, 9 + w, 2, k.sun)
    p.c.light(0, 25, 30, 49, [39, 22, 6])
  } else p.star(0, 11, 3, k.bone)
}
export const rooftop = () => sheet({ w: 384, h: 216, count: 1, paint: terrace }, { idle: [[0], 1] })
export const fence = () => sheet({ w: 384, h: 38, count: 1, paint: rail }, { idle: [[0], 1] })
export const loft = () =>
  sheet(
    {
      w: 120,
      h: 120,
      count: 1,
      paint(p) {
        at(p, 15, 0, () => hatch(p))
      },
    },
    { idle: [[0], 1] },
  )
export const loom = () =>
  sheet(
    {
      w: 80,
      h: 76,
      count: 16,
      columns: 8,
      paint(p, i) {
        at(p, 40, 0, () => lighthouse(p, i))
      },
    },
    { idle: [loop, 6], on: [loop.map((i) => i + 8), 9] },
  )
