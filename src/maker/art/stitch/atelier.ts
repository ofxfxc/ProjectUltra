/** @file 灯芯裁缝铺北墙，玻璃后面是最后一间房才能望见的城。 */
import { type Pixel, k, box, at, sheet, disc, tile, random, seam, thread, facet } from './ink.ts'
import { shade, evening, gas, cable, wash } from './glow.ts'
import { cupboard, cabinet } from './stockroom.ts'

function velvet(p: Pixel) {
  for (let d = 0; d < 2; d++)
    at(
      p,
      d ? 383 : 0,
      0,
      () => {
        tile(
          p,
          shade.wool,
          k.black,
          [102, 0],
          [168, 0],
          [159, 23],
          [145, 43],
          [132, 54],
          [142, 90],
          [108, 97],
        )
        for (let i = 0; i < 5; i++) {
          const x = 133 + i * 8,
            tx = 114 + i * 4
          facet(p, shade.berry, [x - 5, 0], [x, 0], [tx, 52], [tx - 3, 52])
          thread(p, [x, 0], [x - 3, 25], [tx, 49], shade.red)
          p.line(tx, 53, tx + 7, 86, shade.berry)
          p.line(tx + 1, 55, tx + 8, 86, shade.seam)
        }
        thread(p, [166, 0], [164, 29], [132, 52], shade.stove)
        thread(p, [165, 0], [160, 27], [132, 49], k.ochre)
        for (let i = 0; i < 4; i++)
          p.line(110, 49 + i, 134, 55 + i, [k.ink, k.ochre, k.honey, k.rust][i])
        disc(p, 132, 56, 4, k.ink, k.honey, k.bark, k.rose)
        p.line(132, 60, 134, 67, k.honey)
        p.rect(133, 67, 3, 5, k.ochre)
        seam(p, [113, 90], [138, 85], k.ochre, 0, 2, 2)
      },
      !!d,
    )
}
function glass(p: Pixel) {
  box(p, 112, 0, 160, 97, shade.coal, shade.stove)
  evening(p, 118, 0, 148, 85)
  disc(p, 210, 33, 15, k.lavender, k.bone, k.paper)
  p.oval(215, 31, 10, 12, '#484c91')
  p.star(215, 30, 3, k.ice)
  const r = random(197)
  for (let j = 0; j < 2; j++)
    for (let i = 125; i < 256; i += 13) {
      const h = Math.floor(13 + r() * 21) - j * 10,
        u = i + j * 3,
        v = 79 - h,
        c = j ? k.night : '#413464'
      p.rect(u - 6, v, 13, h, c)
      facet(p, c, [u - 8, v + 1], [u, v - 11], [u + 8, v + 1])
      p.rect(u - 4, v - 13, 2, 9, c)
      for (let y = v + 2; y < 75; y += 4)
        for (let k = 0; k < 2; k++)
          if (r() < 0.7) p.rect(u - 4 + 6 * k, y, 2, 2, r() < 0.3 ? '#fdb378' : '#925486')
    }
  for (const y of [21, 52, 80]) {
    p.rect(120, y, 144, 4, shade.seam)
    p.rect(120, y, 144, 1, shade.stove)
  }
  for (const x of [136, 163, 191, 220, 247]) {
    p.rect(x, 0, 4, 88, shade.seam)
    p.rect(x, 0, 1, 88, shade.red)
    p.rect(x + 2, 0, 1, 88, shade.wool)
  }
  for (const x of [166, 223]) {
    p.line(x, 32, x + 7, 25, k.iris)
    p.line(x, 37, x + 12, 25, k.zinc)
  }
  p.rect(105, 79, 176, 19, shade.raisin)
  p.rect(110, 79, 165, 1, shade.clay)
  velvet(p)
}
function lintel(p: Pixel) {
  p.rect(0, 0, 384, 8, shade.coal)
  p.rect(0, 7, 384, 2, shade.wool)
  p.rect(0, 10, 384, 1, shade.red)
  for (let x = 12; x < 366; x += 24) {
    p.rect(x, 7, 16, 1, shade.stove)
    p.rect(x - 1, 10, 11, 2, shade.wool)
  }
  cable(p, 26, 5, 104, 14)
  cable(p, 246, 5, 118, 14)
  p.rect(174, 2, 36, 9, k.ink)
  p.oval(192, 10, 18, 8, shade.raisin)
  p.oval(192, 10, 15, 6, shade.wool)
  for (let i = 0; i < 2; i++) p.line(184, 7 + 6 * i, 201, 13 - 6 * i, k.ochre)
  disc(p, 185, 7, 3, shade.berry, k.honey, k.bark)
  disc(p, 185, 13, 3, shade.berry, k.honey, k.bark)
  p.star(196, 9, 3, k.bone)
}
export function arch(p: Pixel, x: number, y: number) {
  p.oval(x, y - 44, 28, 32, k.black)
  box(p, x - 28, y - 42, 57, 45, k.black, shade.wool)
  p.oval(x, y - 44, 26, 30, shade.wool)
  p.oval(x, y - 45, 23, 27, shade.stove)
  box(p, x - 23, y - 45, 47, 48, shade.coal, k.night)
  p.oval(x, y - 44, 22, 25, k.night)
  wash(p, x - 22, y - 45, 45, 44, [k.night, k.ink, k.black])
  for (let i = 0; i < 3; i++) {
    const w = 18 + i * 3
    box(p, x - w, y - 8 + i * 5, 2 * w + 1, 6, k.ink, shade.lilac)
    p.rect(x - w + 1, y - 7 + i * 5, 2 * w - 1, 1, k.grape)
  }
  disc(p, x, y - 72, 5, k.ink, k.rind, k.ochre, k.bark)
  for (const j of [-1, 1]) {
    const u = x + j * 25
    p.rect(u, y - 44, 1, 42, shade.red)
    p.rect(u, y - 42, 1, 18, k.rust)
    for (const v of [-44, -10]) {
      box(p, u - 4, y + v, 9, 8, k.black, k.bark)
      p.rect(u - 3, y + v + 2, 7, 1, k.ochre)
    }
    p.line(x, y - 54, x + j * 6, y - 48, k.honey)
    p.line(x, y - 53, x + j * 6, y - 47, k.bone)
  }
  p.rect(x - 1, y - 52, 3, 11, k.honey)
}
export function panel(p: Pixel) {
  p.rect(0, 0, 384, 98, shade.coal)
  for (let x = 0; x < 384; x += 8) p.rect(x, 0, 7, 98, shade.seam)
  glass(p)
  cupboard(p, 16, 92, 102)
  cupboard(p, 265, 94, 40)
  cabinet(p, 20, 77, 94)
  for (let i = 0; i < 2; i++)
    at(
      p,
      i ? 383 : 0,
      0,
      () => {
        box(p, 107, 5, 11, 95, k.black, shade.raisin)
        p.rect(110, 6, 4, 87, shade.berry)
        p.rect(113, 8, 1, 78, shade.red)
        for (const y of [14, 33, 77, 90]) {
          box(p, 105, y, 16, 8, k.black, shade.wool)
          p.rect(106, y + 1, 14, 1, shade.stove)
          p.rect(110, y + 3, 5, 2, k.rind)
        }
        p.rect(0, 0, 13, 98, shade.coal)
        p.rect(14, 6, 2, 92, shade.red)
      },
      !!i,
    )
  arch(p, 336, 96)
  lintel(p)
  gas(p, 53, 22)
  gas(p, 128, 27)
  gas(p, 255, 27)
  for (const [x, y] of [
    [53, 34],
    [128, 39],
    [255, 39],
  ]) {
    p.c.light(x, y, 40, 46, [40, 9, 0])
    p.c.light(x, y, 21, 25, [41, 20, 4])
  }
  p.c.light(208, 35, 48, 84, [7, 20, 42])
  p.c.light(336, 56, 27, 37, [25, 4, 0])
}
export const shopWall = () => sheet({ w: 384, h: 104, count: 1, paint: panel }, { idle: [[0], 1] })
