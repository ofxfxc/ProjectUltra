/** @file 天台远景。窗里只露出屋脊，上楼以后才看见街道尽头的海湾。 */
import { type Pixel, type Dot, k, sheet, loop, random, facet, disc, seam, thread } from './ink.ts'
import { wash } from './glow.ts'

function houses(p: Pixel) {
  const r = random(8397)
  for (let layer = 0; layer < 3; layer++) {
    const w = [9, 15, 21][layer],
      rise = [68, 80, 90][layer]
    const shade = ['#554383', '#342e64', '#1d1d42'][layer]
    const roof = ['#413977', '#2a2550', '#14132e'][layer]
    for (let u = 0; u < 384; u += w) {
      const width = Math.min(w, 384 - u),
        h = 6 + Math.floor(r() * (w + 12)),
        y = Math.round(
          rise + 7 * Math.sin(u * 0.025) - h + Math.max(0, Math.round(24 - Math.abs(239 - u) * 0.45)),
        )
      const x = u + Math.floor(width / 2)
      const top = y - Math.round((0.5 + r()) * w)
      p.rect(u, y, width, h + 28, shade)
      facet(p, roof, [u, y], [x, top], [u + width - 1, y])
      if (r() > 0.71 && width >= 8) {
        p.rect(x - 1, top - 10, 2, 11, roof)
        p.rect(x - 3, top - 7, 6, 1, roof)
        p.rect(x, top - 10, 1, 1, k.honey)
      }
      if (width >= 9) {
        p.line(u + 1, y - 2, x, top, '#875389')
        const first = r() > 0.75 ? k.sand : '#d07194'
        for (let xx = u + 2; xx < u + width - 2; xx += 4) {
          for (let yy = y + 3; yy < Math.min(103, y + h + 6); yy += 5) {
            if (r() > 0.34) p.rect(xx, yy, 2, 3, r() > 0.45 ? first : '#725081')
          }
        }
      }
    }
  }
}
function moon(p: Pixel) {
  const { bone, paper, sand, ice } = k
  disc(p, 239, 37, 27, '#958ad0', bone, sand, bone, paper)
  p.oval(249, 31, 19, 20, '#4c4184')
  p.oval(244, 35, 17, 18, '#4c4184')
  p.star(249, 32, 6, sand)
  p.star(249, 32, 3, paper)
  p.star(253, 22, 1, ice)
  p.c.light(236, 32, 85, 77, [18, 19, 21])
}
export function skyline(p: Pixel) {
  wash(p, 0, 0, 384, 216, [
    '#16173b',
    '#3d3479',
    '#8a509c',
    '#e37594',
    '#f69982',
    '#54346d',
    '#26224d',
    '#1d1738',
    '#140e29',
  ])
  const r = random(47)
  for (let i = 0; i < 192; i++) {
    const x = 3 + Math.floor(r() * 377),
      y = 3 + Math.floor(r() * 73)
    if (i % 17 === 0) p.star(x, y, 2, k.ice)
    else p.rect(x, y, 1, 1, i % 3 ? k.iris : k.lavender)
  }
  moon(p)
  for (let i = 0; i < 42; i++) {
    const x = r() * 337,
      y = 37 + r() * 32
    p.rect(x, y, 10 + r() * 36, 1, i % 3 ? '#945da8' : k.pink)
  }
  for (let i = 0; i < 6; i++) {
    const u = [32, 127, 176, 269, 311, 353][i],
      h = [41, 17, 27, 23, 28, 31][i]
    thread(p, [u - 30, h + 43], [u, h], [u + 30, h + 43], '#805695')
  }
  houses(p)
  wash(p, 0, 102, 384, 52, ['#54346b', '#392b70', '#292250', '#161431'])
  for (let j = 0; j < 500; j++) {
    const x = Math.floor(r() * 373),
      y = 103 + r() * 47
    const bright = Math.abs(x - 238) < Math.abs(y - 101) * 0.55 + r() * 18
    p.rect(x, y, 2 + r() * 8, 1, bright ? (j % 4 ? k.pink : k.sand) : j % 3 ? '#614177' : '#9964a1')
  }
  p.c.light(305, 101, 175, 89, [5, 6, 30])
}
export function glimmer(p: Pixel, i: number) {
  const points: Dot[] = [
    [32, 16],
    [67, 31],
    [87, 27],
    [108, 38],
    [146, 15],
    [190, 33],
    [206, 13],
    [262, 27],
    [312, 11],
    [336, 28],
    [374, 19],
  ]
  const r = random(975)
  for (const [j, [x, y]] of points.entries()) {
    const n = (i + j * 5) & 7
    p.star(x, y, [1, 2, 3, 2, 1, 1, 0, 1][n], j % 3 ? k.ice : k.sand)
    if (n === 2) seam(p, [x - 4, y + 5], [x - 1, y + 2], k.iris)
  }
  for (let j = 0; j < 14; j++) {
    const a = (i + 2 * j) & 7
    const x = Math.floor(r() * 370),
      y = 103 + Math.floor(r() * 19)
    if (a < 5) p.rect(x + a, y, 4 + a, 1, j % 2 ? k.pink : k.iris)
  }
}
export const port = () => sheet({ w: 384, h: 216, count: 1, paint: skyline }, { idle: [[0], 1] })
export const ripples = () =>
  sheet({ w: 384, h: 124, count: 8, columns: 4, paint: glimmer }, { idle: [loop, 5] })
