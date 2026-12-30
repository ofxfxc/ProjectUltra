/** @file 天台的日光、云带与巨大的射电天线。 */
import { random, at, facet, milk, foam, peach, gold, plum, trench, type Pixel } from './paint.ts'
import { skyline } from './ocean.ts'

function sun(p: Pixel, x: number, y: number, submerged: boolean) {
  const back = submerged ? '#d06e9c' : '#ffae76',
    outer = submerged ? '#ee939d' : '#ffcc87'
  p.oval(x, y, 43, 43, back)
  p.oval(x, y, 34, 34, outer)
  p.oval(x, y, 28, 28, submerged ? '#ffbd9b' : milk)
  p.oval(x, y, 25, 25, submerged ? '#ffe5a6' : foam)
  for (let i = 0; i < 4; i++) p.rect(x - 24, y + 10 + i * 4, 49, 1, submerged ? peach : gold)
}
/** @brief 铺开日落，云层轮廓逐列错开。 */
export function evening(p: Pixel, dark: boolean, n: number) {
  const bands = dark
    ? ['#442b77', '#5d3b92', '#834799', '#a056a0', '#bc6099', '#cc698d', '#df7183', '#ec8687', '#ffb48b']
    : ['#5b3d85', '#73519b', '#a664a9', '#cc79ad', '#e9899d', '#f59593', '#ffa982', '#ffbd7c', '#ffe696']
  const r = random(99)
  for (let i = 0; i < 9; i++) p.rect(0, i * 12, 384, 12, bands[i])
  for (let i = 0; i < 148; i++) {
    const x = 3 + Math.floor(r() * 378),
      y = 3 + Math.floor(r() * 57)
    p.rect(x, y, 1, 1, i % 2 ? milk : bands[Math.floor(y / 12) + 1])
    if ((i + n) % 45 === 0) p.star(x, y, 2, milk)
  }
  sun(p, dark ? 123 : 193, 51, dark)
  for (let i = 0; i < 45; i++) {
    const y = 6 + Math.floor(r() * 70),
      x = Math.floor(r() * 313) + n
    const w = 12 + Math.floor(r() * 50)
    p.rect(x, y, w, 1, bands[Math.min(8, Math.floor(y / 12) + 1)])
    p.rect(x + 4, y + 1, Math.floor(w * 0.55), 1, bands[Math.min(8, Math.floor(y / 12) + 1)])
  }
  for (const right of [false, true])
    at(p, right ? 383 : 0, 0, right, () => {
      for (const [x, y] of [
        [3, 26],
        [35, 55],
        [93, 74],
      ]) {
        for (let j = 0; j < 5; j++) {
          const a = x + 18 * j + n - 2,
            b = y + Math.round(r() * 9) - 2
          const w = 9 + Math.round(r() * 15),
            h = 4 + Math.round(r() * 6)
          p.oval(Math.max(w, a), b, w, h, dark ? '#ae5b99' : '#ec8fa2')
          p.rect(Math.max(0, a - w), b, w * 2, h + 3, dark ? '#ad5491' : '#dd80a1')
          p.rect(Math.max(0, a - w), b + h + 3, w * 2, 1, peach)
        }
      }
    })
  skyline(p, true)
}

/** @brief 远景信号塔的剪影。 */
export function aerial(p: Pixel, x: number, y: number, flip: boolean, n: number) {
  at(p, x, y, flip, () => {
    const dark = trench
    p.rect(-10, 19, 20, 4, dark)
    facet(p, dark, [0, -6], [-14, 35], [12, 35])
    p.rect(-11, 32, 24, 24, dark)
    facet(p, dark, [-8, -10], [18, 7], [7, 8], [-3, 3], [-8, -4])
    p.line(-8, -10, 18, 7, plum)
    p.line(-7, -8, 12, -11, dark)
    p.line(12, -11, 17, 6, dark)
    p.line(3, 1, 12, -11, dark)
    p.oval(12, -11, 2, 2, dark)
    for (let i = 0; i < 3; i++) p.rect(-5, 23 + i * 3, 12, 1, plum)
    if (n === 2) p.star(12, -11, 2, milk)
  })
}
