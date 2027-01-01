/** @file 裁缝铺地板。灯下边缘暖，室内阴影偏紫；地毯两侧标出可行走的中道。 */
import { type Pixel, k, sheet, at, seam, disc, random, facet } from './ink.ts'
import { shade } from './glow.ts'

function boards(p: Pixel, y0: number) {
  const r = random(813)
  for (let y = y0; y < 216; y += 12) {
    let x = 0
    while (x < 384) {
      const w = Math.min(384 - x, Math.floor(33 + r() * 36)),
        room = 384 - x - w
      const size = room > 0 && room <= 12 ? w + room : w
      const light = Math.abs(x + size / 2 - 192) < 155 && y > 100 && y < 183
      const fill = (
        light
          ? ['#492941', '#492743', '#522e45', '#502740']
          : ['#301e38', '#381f3c', '#3a2140', '#3b203e']
      )[Math.floor(r() * 4)]
      p.rect(x, y, size, 12, shade.seam)
      p.rect(x + 1, y + 1, size - 1, 10, fill)
      const trim = light ? shade.rim : shade.lilac
      p.rect(x + 1, y + 1, size - 1, 1, trim)
      p.rect(x + 1, y + 2, 1, 8, light ? shade.mid : shade.floor)
      for (let i = 0; i < 3; i++) {
        const dw = Math.round(r() * (size - 10))
        p.rect(
          x + 4 + r() * (size - 8 - dw),
          y + 3 + r() * 6,
          dw,
          1,
          i ? (light ? shade.mid : shade.floor) : light ? '#442138' : '#291934',
        )
      }
      for (const offset of [3, size - 4]) {
        p.rect(x + offset, y + 5, 1, 2, shade.seam)
        p.rect(x + offset, y + 7, 1, 1, trim)
      }
      x += size
    }
  }
}
function diamond(p: Pixel, x: number, y: number, width: number, height: number, color: string) {
  for (const j of [-1, 1]) {
    p.line(x - width, y, x, y + height * j, color)
    p.line(x, y + height * j, x + width, y, color)
  }
}
function runner(p: Pixel) {
  const middle = '#78233f'
  p.rect(137, 97, 111, 119, k.ink)
  for (const [i, color] of [
    shade.wool,
    shade.clay,
    shade.raisin,
    shade.berry,
    shade.berry,
    shade.clay,
    shade.red,
    middle,
  ].entries()) {
    const dx = [0, 2, 3, 4, 10, 11, 12, 14][i]
    p.rect(139 + dx, 98, 107 - dx * 2, 118, color)
  }
  for (const sign of [-1, 1]) {
    const x = 192 + sign * 46
    seam(p, [x, 99], [x, 215], k.rust, 0, 4, 2)
    for (let y = 107; y <= 210; y += 10) {
      diamond(p, x, y, 3, 4, shade.clay)
      p.rect(x - 1, y - 1, 3, 3, k.bark)
      p.rect(x, y, 1, 1, k.honey)
    }
  }
  for (let i = 0; i < 2; i++) {
    diamond(p, 192, 161, 39 - i * 3, 32 - i * 3, shade.red)
    diamond(p, 192, 161, 28 - i * 6, 20 - i * 5, shade.red)
  }
  for (let j = 0; j < 4; j++)
    for (const sign of [-1, 1]) {
      const x = 192 + sign * (32 - 6 * j)
      const y = 161 + (j % 2 ? -1 : 1) * (j + 1)
      p.star(x, y, 2, shade.red)
    }
  disc(p, 192, 161, 9, k.bark, shade.red, middle)
  p.star(192, 161, 6, shade.red)
}
export function parquet(p: Pixel) {
  p.rect(0, 0, 384, 216, shade.coal)
  boards(p, 96)
  runner(p)
  for (let i = 0; i < 2; i++)
    at(
      p,
      i ? 383 : 0,
      0,
      () => {
        facet(p, shade.coal, [0, 96], [24, 96], [24, 108], [13, 130], [13, 196], [31, 216], [0, 216])
        p.rect(0, 199, 21, 17, shade.coal)
      },
      !!i,
    )
  for (const x of [55, 120, 248, 339]) p.c.light(x, 104, 52, 89, [24, 7, -2])
  p.c.light(192, 129, 82, 90, [14, 6, 15])
  p.c.light(192, 212, 370, 42, [-12, -6, -5])
  p.rect(0, 208, 384, 8, shade.coal)
  p.rect(0, 206, 384, 2, shade.low)
}
export const floor = () => sheet({ w: 384, h: 216, count: 1, paint: parquet }, { idle: [[0], 1] })
