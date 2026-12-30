/** @file 一扇带星形锁的店门。左右门扇沿墙内滑轨打开，能从门洞看到另一侧的星光。 */
import type { Pixel } from '../art/pixel.ts'
const ink = '#090926',
  metal = '#7b4155',
  rim = '#e49751',
  light = '#ffe8a2'

/** @brief open 从 0 到 1。门缝和地上的光都跟随同一个开合进度。 */
export function arch(p: Pixel, open: number, t: number) {
  const gap = Math.round(7 * open)
  p.oval(0, 0, 14, 2, '#05092399')
  p.rect(-12, -20, 25, 21, ink)
  p.rect(-10, -23, 21, 3, ink)
  p.rect(-7, -24, 15, 1, ink)
  p.rect(-10, -21, 21, 2, metal)
  p.rect(-8, -22, 17, 1, rim)
  p.rect(-5, -23, 11, 1, light)
  p.rect(-8, -19, 17, 18, '#1b1551')
  for (let y = 0; y < 7; y++)
    p.rect(
      -7,
      y - 9,
      15,
      1,
      ['#2c2876', '#323085', '#4553a8', '#598fe0', '#64bef1', '#96e0fa', '#dffbff'][y],
    )
  for (const [i, x, y] of [
    [0, 0, -13],
    [1, 3, -15],
    [2, -4, -11],
    [3, 5, -8],
    [4, -3, -16],
    [5, 1, -6],
  ]) {
    const shimmer = Math.sin(t * Math.PI + i * 2)
    if (shimmer > -0.45) p.rect(x, y, 1, 1, shimmer > 0.5 ? '#f0fcff' : '#949fed')
    if (shimmer > 0.91) {
      p.rect(x - 1, y, 3, 1, '#8beeff')
      p.rect(x, y - 1, 1, 3, '#fff')
    }
  }
  for (const side of [-1, 1]) {
    const r = (x: number, y: number, w: number, h: number, color: string) =>
      p.rect(side < 0 ? 1 - x - w : x, y, w, h, color)
    r(9, -19, 2, 18, '#5f3354')
    r(9, -19, 1, 16, rim)
    r(8, -19, 4, 2, ink)
    r(8, -19, 4, 1, light)
    r(9, -17, 2, 1, metal)
    r(8, -4, 4, 4, ink)
    r(9, -3, 2, 2, metal)
    r(8, -4, 4, 1, rim)
    r(11, -20, 2, 2, ink)
    r(10, -20, 2, 1, rim)
    for (let x = gap + 1; x <= 7; x++) {
      const offset = x - gap
      r(
        x,
        -17,
        1,
        16,
        offset === 1 ? '#a35b5e' : offset === 2 ? '#75405d' : offset === 7 ? '#512651' : '#371e47',
      )
      if (offset === 3 || offset === 6) r(x, -16, 1, 6, '#67445f')
      if (offset === 4 || offset === 5) {
        r(x, -16, 1, 1, '#ba7169')
        r(x, -8, 1, 1, '#7c4d63')
      }
      if (offset === 1) {
        r(x, -10, 1, 2, light)
        r(x, -16, 1, 1, rim)
      }
    }
  }
  p.rect(-8, -1, 17, 1, rim)
  p.rect(-10, 0, 21, 1, '#8b4654')
  if (gap) {
    p.rect(-gap + 1, -2, gap * 2 - 1, 2, '#fffeee')
    for (let i = 0; i < 5; i++)
      p.rect(
        1 - gap - i,
        i,
        (gap + i) * 2 - 1,
        1,
        ['#f6fbffed', '#afe9ffbb', '#62cfff81', '#53b1ff52', '#519afa33'][i],
      )
  }
  p.rect(-3, -21, 7, 3, ink)
  p.rect(-2, -22, 5, 5, ink)
  const jewel = open > 0.5 ? '#8bffff' : '#fc786a'
  p.rect(-2, -20, 5, 1, jewel)
  p.rect(0, -22, 1, 5, jewel)
  p.rect(-1, -21, 3, 3, jewel)
  p.rect(0, -21, 1, 2, '#ffffe3')
}
