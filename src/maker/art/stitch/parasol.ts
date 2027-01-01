/** @file 海报近景。伞沿的线头从一根伞骨传到下一根，风从海面吹向画面右方。 */
import { type Pixel, at, k, tile, seam, thread, sway, disc, facet } from './ink.ts'

/** @brief 伞尖、伞骨和伞柄共用原点，布面由两片各四道褶子构成。 */
export function parasol(p: Pixel, i: number) {
  const { brick, bark, wine, ink, port, rose, apricot, honey, sand, bone, peach, light } = k
  p.rect(-2, -12, 5, 94, ink)
  p.rect(-1, -10, 3, 91, k.ochre)
  p.rect(-1, 0, 1, 82, bone)
  for (let n = 5; n > 0; n--) {
    thread(p, [1 - n, 78], [1 - n, 94], [-12, 85 - n], n === 5 || n === 1 ? ink : n === 4 ? bone : honey)
  }
  p.oval(0, 26, 59, 11, ink)
  p.oval(0, 26, 57, 10, port)
  p.oval(0, 26, 51, 8, wine)
  for (const x of [-54, -38, -20, 0, 20, 38, 54]) {
    p.line(0, 20, x, 32, ink)
    p.line(0, 20, x, 30, k.mauve)
  }
  p.rect(-3, 23, 7, 15, bark)
  p.rect(-1, 24, 3, 13, k.ochre)
  for (const sign of [-1, 1]) {
    const lit = sign === -1
    at(
      p,
      0,
      0,
      () => {
        tile(
          p,
          lit ? brick : bark,
          ink,
          [0, -5],
          [13, -4],
          [28, -1],
          [41, 5],
          [51, 12],
          [59, 21],
          [64, 32],
          [57, 29],
          [51, 29],
          [45, 32],
          [34, 27],
          [23, 31],
          [11, 28],
          [0, 31],
        )
        facet(
          p,
          lit ? k.rose : brick,
          [0, -5],
          [20, -3],
          [34, 2],
          [44, 11],
          [50, 22],
          [47, 21],
          [43, 27],
          [25, 26],
        )
        tile(
          p,
          lit ? '#ff4957' : '#d12e53',
          bark,
          [0, -5],
          [12, -4],
          [22, 0],
          [31, 6],
          [39, 16],
          [45, 31],
          [36, 28],
          [30, 28],
          [24, 31],
          [13, 28],
          [0, 31],
        )
        tile(
          p,
          lit ? '#ff6850' : rose,
          bark,
          [0, -5],
          [9, -3],
          [15, 1],
          [21, 12],
          [25, 31],
          [15, 28],
          [9, 28],
          [0, 31],
        )
        thread(p, [1, -4], [18, -3], [24, 29], lit ? sand : peach)
        thread(p, [4, -4], [34, -3], [44, 29], lit ? peach : rose)
        thread(p, [7, -4], [50, 0], [63, 30], lit ? apricot : k.pink)
        if (lit) {
          facet(p, apricot, [4, -2], [9, 0], [13, 4], [16, 11], [15, 14], [11, 10], [10, 4])
          p.line(7, 0, 13, 5, bone)
          p.line(31, 7, 36, 13, light)
          p.line(36, 7, 50, 17, peach)
          p.line(24, 0, 31, 3, bone)
          p.line(20, 12, 22, 19, k.light)
          p.star(10, 5, 2, bone)
        } else {
          p.line(8, 3, 14, 14, peach)
          p.line(20, 1, 28, 6, k.pink)
        }
        for (const [x, mid, to] of [
          [0, 12, 25],
          [25, 35, 45],
          [45, 54, 64],
        ]) {
          const phase = lit ? i : 8 - i
          seam(p, [x + 1, 25], [mid, 22], sand, phase, 3, 1)
          seam(p, [mid, 22], [to - 1, 25], sand, phase + 2, 3, 1)
          thread(p, [x, 31], [mid, 24], [to, 31], honey)
          thread(p, [x, 30], [mid, 23], [to, 30], lit ? bone : sand)
          const m = mid === 12 ? 3 : 2
          p.star(mid, 18, m, lit ? bone : sand)
          disc(p, to, 31, 2, wine, honey, bone)
        }
        for (const x of [45, 64]) {
          const w = sign * (2 + sway[(i + (x === 45 ? 1 : 0)) & 7]),
            y = x === 45 ? 38 : 42
          thread(p, [x, 32], [x, 35], [x + w, y], honey)
          disc(p, x + w, y, 2, bark, honey, bone)
          p.line(x + w, y + 2, x + w * 2, y + 6, rose)
          p.line(x + w + 1, y + 2, x + w * 2 + 1, y + 4, apricot)
        }
      },
      sign < 0,
    )
  }
  p.line(0, -6, 0, 31, apricot)
  p.line(-1, -5, 0, 29, bone)
  disc(p, 0, -6, 4, ink, k.rust, honey, sand)
  p.rect(-2, -8, 3, 2, bone)
  disc(p, 0, 30, 3, bark, honey, bone)
  p.star(0, -13, 4, sand)
  p.c.light(0, -13, 23, 20, [40, 21, 7])
}
