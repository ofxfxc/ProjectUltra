/** @file 剪刀机架。两扇门用相同高度安放，旋梭后方的窗比地板慢一层。 */
import { type Pixel, k, at, tile, seam, disc, box, thread, sheet, loop, sway } from './ink.ts'
import { arch } from './atelier.ts'
import { gas, evening, cable } from './glow.ts'
import { joint } from './tailors.ts'

function reel(p: Pixel, x: number, y: number, scale: number) {
  const { ink, night, lead, iron, deep, blue, teal } = k
  const r = scale
  disc(p, x, y, r, ink, lead, iron, blue, lead, night)
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4
    const u = Math.round((r - 5) * Math.cos(a)),
      v = Math.round((r - 5) * Math.sin(a))
    joint(p, [x, y], [x + u, y + v], 2, ink, iron, blue)
    p.rect(x + u - 1, y + v - 1, 3, 3, deep)
    p.rect(x + u, y + v, 1, 1, k.mint)
  }
  disc(p, x, y, 6, ink, teal, deep, ink, k.honey)
}
function beam(p: Pixel, x: number) {
  const { ink, night, lead, blue, teal, iron } = k
  box(p, x - 7, 0, 15, 96, ink, night)
  p.rect(x - 5, 3, 11, 92, lead)
  p.rect(x - 3, 1, 5, 94, night)
  p.rect(x - 5, 7, 1, 81, iron)
  for (let v = 7; v < 89; v += 15) {
    p.line(x - 2, v, x + 2, v + 8, iron)
    p.line(x + 2, v + 8, x - 2, v + 13, lead)
  }
  for (let i = 0; i < 3; i++) {
    const v = [12, 43, 82][i]
    box(p, x - 9, v, 19, 11, ink, iron)
    p.rect(x - 8, v + 2, 17, 7, lead)
    p.rect(x - 7, v + 1, 8, 1, blue)
    for (const d of [-5, 5]) disc(p, x + d, v + 5, 2, ink, teal, k.jade)
  }
}
export function rig(p: Pixel) {
  const { ink, night, port, slate, deep, grape } = k
  p.rect(0, 0, 384, 95, night)
  evening(p, 76, 0, 232, 89, 83)
  for (let i = 0; i < 2; i++)
    at(
      p,
      i ? 383 : 0,
      0,
      () => {
        for (let x = 18; x < 155; x += 19) {
          const y = 30 + ((x * 11) % 31)
          p.rect(x, y, 17, 90 - y, slate)
          p.rect(x + 1, y + 1, 8, 84 - y, grape)
          p.rect(x + 3, y - 14, 5, 22, slate)
          seam(p, [x + 4, y + 4], [x + 4, 78], k.pink)
        }
        for (const y of [64, 77, 84]) p.rect(0, y, 192, 4, ink)
        for (let x = 0; x < 187; x += 12) p.rect(x, 63, 4, 22, night)
        p.rect(0, 78, 192, 15, port)
        p.rect(6, 84, 186, 8, k.deep)
        p.rect(6, 84, 186, 1, k.iron)
        p.rect(6, 90, 186, 2, k.navy)
        for (let x = 10; x < 186; x += 13) p.rect(x, 86, 3, 2, k.night)
        p.rect(0, 0, 76, 94, k.night)
        for (let v = 12; v < 84; v += 14) {
          box(p, 3, v, 82, 14, k.navy, slate)
          p.rect(5, v + 2, 78, 11, night)
          p.rect(4, v + 1, 36, 1, deep)
        }
        for (const x of [9, 75, 153]) beam(p, x)
        p.rect(0, 0, 192, 11, ink)
        p.rect(8, 1, 184, 3, slate)
        seam(p, [9, 6], [189, 6], deep, 0, 9, 3)
        for (let j = 0; j < 2; j++) {
          p.line(77, 20 + j * 3, 123, 51 + j * 3, ink)
          p.line(85, 9 + j * 3, 134, 43 + j * 3, k.rind)
        }
        reel(p, 114, 53, 23)
        reel(p, 87, 24, 13)
        p.line(114, 30, 191, 17, ink)
        p.line(114, 31, 191, 18, k.honey)
        p.line(117, 74, 191, 36, ink)
        p.line(117, 73, 191, 35, k.apricot)
        cable(p, 63, 4, 91, 12)
        gas(p, 77, 32)
        arch(p, 40, 94)
      },
      !!i,
    )
  for (const x of [40, 344]) p.c.light(x, 55, 29, 39, [16, 7, 14])
  for (const x of [77, 306]) p.c.light(x, 44, 33, 41, [55, 17, 2])
}
function blade(p: Pixel, w: number) {
  const { ink, lead, iron, blue, zinc, silver, ice, bone } = k
  const x = 27 + w,
    y = 37
  tile(p, iron, ink, [-4, -5], [3, -7], [7, 2], [x, y], [x - 10, y - 6], [-4, 8])
  tile(p, zinc, lead, [0, 0], [4, 1], [x - 1, y - 2], [x - 12, y - 11], [0, 7])
  p.line(4, 4, x - 2, y - 3, ice)
  p.line(2, 4, x - 5, y - 5, silver)
  seam(p, [2, 7], [x - 8, y - 8], blue, 0, 2, 3)
  const u = -15 - Math.round(w * 0.5)
  joint(p, [0, -3], [u, -20], 4, ink, k.rind, k.ochre, k.honey)
  disc(p, u, -22, 13, ink, k.rind, k.honey, k.ochre, k.rust, k.rind, ink, k.slate, k.night)
  p.oval(u, -22, 5, 5, k.night)
  p.line(u - 9, -27, u - 3, -32, bone)
  p.line(u + 3, -12, u + 9, -15, k.sand)
  p.rect(u - 7, -30, 3, 1, ice)
}
export function mill(p: Pixel, n: number) {
  const w = sway[n] * 3
  for (const j of [-1, 1]) {
    p.line(j * 17, 0, j * 16, 26, k.ink)
    seam(p, [j * 17, 0], [j * 16, 22], k.honey, n, 2, 2)
    at(p, 0, 44, () => blade(p, w), j < 0)
  }
  disc(p, 0, 44, 10, k.ink, k.rind, k.ochre, k.honey, k.rust, k.bark)
  p.star(0, 44, 5, k.sun)
  p.star(0, 44, 3, k.paper)
  thread(p, [-42, 33], [-33, 50 + w], [0, 49], k.rose)
  thread(p, [0, 49], [15, 60 - w], [42, 39], k.rose)
  p.star(-24, 62 + sway[n], 2, k.mint)
  p.star(25, 32 - sway[n], 1, k.ice)
}
export const workshop = () => sheet({ w: 384, h: 102, count: 1, paint: rig }, { idle: [[0], 1] })
export const millwheel = () =>
  sheet(
    {
      w: 90,
      h: 84,
      count: 8,
      columns: 4,
      paint(p, i) {
        at(p, 45, 0, () => mill(p, i))
      },
    },
    { idle: [loop, 6] },
  )
