/** @file 柜架和纱线。纱筒、玻璃药瓶与布卷也可以单独摆到柜台上。 */
import { type Pixel, k, disc, box, seam, random, at, tile } from './ink.ts'
import { shade } from './glow.ts'

const fabrics = [
  [k.bark, k.rose, k.peach],
  [k.deep, k.teal, k.mint],
  [k.plum, k.grape, k.lavender],
  [k.rind, k.ochre, k.sand],
  [k.iron, k.blue, k.silver],
  [k.plum, k.mauve, k.pink],
] as const
export function bobbin(p: Pixel, x: number, y: number, dye: number, h = 9) {
  const [a, b, c] = fabrics[dye % fabrics.length]
  box(p, x - 5, y - h, 11, h, k.black, a)
  for (let j = 2; j < h - 2; j += 2) {
    p.line(x - 3, y - j, x + 2, y - j - 1, b)
    p.rect(x - 2, y - j, 1, 1, c)
  }
  for (const v of [y - 2, y - h]) {
    box(p, x - 6, v - 1, 13, 4, k.black, k.rind)
    p.rect(x - 4, v, 8, 1, k.ochre)
    p.rect(x - 3, v, 2, 1, k.sand)
  }
  p.rect(x - 1, y - h - 2, 3, 1, k.rind)
}
export function jars(p: Pixel, x: number, y: number, dye: number, h = 10) {
  const [a, b, c] = fabrics[dye % fabrics.length]
  box(p, x - 4, y - h + 3, 9, h - 2, k.black, a)
  p.rect(x - 1, y - h, 3, 4, a)
  p.rect(x - 2, y - h - 1, 5, 2, k.rind)
  p.rect(x - 2, y - h, 3, 1, k.ochre)
  p.rect(x - 3, y - h + 4, 3, h - 5, b)
  p.rect(x - 2, y - h + 4, 1, 2, c)
  p.rect(x - 3, y - 5, 7, 3, shade.raisin)
  p.rect(x - 1, y - 4, 2, 1, k.honey)
}
function roll(p: Pixel, x: number, y: number, t: number, h: number) {
  const [a, b, c] = fabrics[t % fabrics.length]
  tile(p, a, k.black, [x - 5, y], [x - 3, y - h], [x + 3, y - h], [x + 2, y])
  p.line(x - 1, y - h + 2, x - 2, y - 3, b)
  p.line(x, y - h + 2, x - 1, y - 3, b)
  p.oval(x, y - h, 4, 2, k.black)
  p.oval(x, y - h, 3, 1, b)
  p.rect(x - 1, y - h, 2, 1, a)
  p.rect(x - 3, y - h + 4, 4, 1, c)
  p.rect(x - 4, y - 4, 6, 2, k.rind)
  p.rect(x - 2, y - 4, 2, 1, k.honey)
}
function stack(p: Pixel, x: number, y: number, n: number) {
  for (let j = 0; j < 4; j++) {
    const [a, b, c] = fabrics[(n + j) % 6],
      u = x - 11 + (j % 2) * 2,
      v = y - j * 4
    box(p, u, v - 5, 23, 6, k.ink, a)
    p.rect(u + 1, v - 4, 20, 2, b)
    p.rect(u + 15, v - 3, 6, 1, c)
    p.rect(u + 4, v - 3, 1, 3, a)
  }
}
/** @brief 横梁、铜角和三排不同高度的库存。 */
export function cupboard(p: Pixel, x: number, y: number, size: number) {
  const r = random(87 + size)
  box(p, x, y - 80, size, 82, k.black, shade.seam)
  p.rect(x + 2, y - 76, size - 4, 72, k.ink)
  for (let j = 0; j < 3; j++) {
    const v = y - 2 - j * 25
    p.rect(x + 4, v - 20, size - 8, 19, shade.seam)
    p.rect(x + 4, v - 19, size - 8, 4, shade.coal)
    for (let i = x + 6; i < x + size - 20; ) {
      const variant = Math.floor(r() * 10),
        id = Math.floor(r() * 6)
      if (variant <= 2 && i < x + size - 29) {
        stack(p, i + 11, v, id)
        i += 25
      } else if (variant <= 4) {
        bobbin(p, i + 7, v, id, 12)
        i += 14
      } else if (variant <= 6) {
        jars(p, i + 6, v, id, 12 + Math.floor(5 * r()))
        i += 11
      } else {
        roll(p, i + 5, v, id, 12 + Math.floor(6 * r()))
        i += 8
      }
    }
    box(p, x + 2, v, size - 4, 6, k.black, shade.wool)
    p.rect(x + 3, v + 1, size - 6, 1, shade.red)
    for (let u = x + 7; u < x + size - 14; u += 18) p.rect(u, v + 1, 7, 1, shade.stove)
  }
  for (const [i, u] of [x, x + size - 6].entries()) {
    box(p, u, y - 81, 7, 84, k.black, shade.wool)
    p.rect(u + (i ? 1 : 4), y - 79, 1, 75, shade.red)
    seam(p, [u + 3, y - 80], [u + 3, y], shade.berry, 1, 2, 4)
    for (const q of [-76, -53, -28, -3]) {
      p.rect(u - 1, y + q, 8, 5, k.black)
      p.rect(u, y + q + 1, 7, 3, k.rind)
      p.rect(u + 1, y + q + 1, 4, 1, k.ochre)
      p.rect(u + 3, y + q + 2, 1, 1, k.sand)
    }
  }
}
export function cabinet(p: Pixel, x: number, y: number, w: number) {
  at(p, x, y, () => {
    box(p, 0, 0, w, 20, k.black, shade.wool)
    p.rect(1, 1, w - 2, 2, shade.red)
    for (let i = 0; i < 2; i++) {
      const u = i * (Math.floor(w / 2) - 2) + 3
      box(p, u, 4, Math.floor(w / 2) - 4, 13, k.bark, k.ink)
      p.rect(u + 1, 6, Math.floor(w / 2) - 6, 9, shade.wool)
      p.rect(u + 1, 5, Math.floor(w / 2) - 6, 1, shade.berry)
      disc(p, u + Math.floor(w / 4) - 2, 10, 3, k.ink, k.rind, k.honey, k.bone)
    }
  })
}
