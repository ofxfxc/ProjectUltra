/** @file 影子的一寸布有自己的脚和伞。离开、等候、合伞和分路各用一个片段。 */
import { type Pixel, at, k, tile, seam, thread, loop, sheet, sway, disc } from './ink.ts'

/** @brief 缝线用两套相位，沿着伞沿从左向右滚动。 */
export function canopy(p: Pixel, i: number, closed = false) {
  const { ink, slate, rose, pink, peach, bark, brick, apricot, plum, honey, bone } = k
  p.rect(-1, -1, 3, 26, ink)
  p.rect(0, 0, 1, 25, honey)
  thread(p, [0, 23], [0, 30], [-5, 25], k.ochre)
  thread(p, [0, 23], [0, 28], [-5, 24], bone)
  if (closed) {
    tile(p, brick, ink, [0, -4], [-5, 14], [0, 12], [4, 15])
    p.line(-1, 5, -2, 11, rose)
    p.rect(-2, 6, 5, 2, honey)
    return
  }
  p.oval(0, 7, 21, 5, k.ink)
  p.oval(0, 7, 20, 4, plum)
  for (const x of [-18, -9, 0, 9, 18]) p.line(x, 8, 0, 2, bark)
  p.rect(-1, 7, 3, 4, bark)
  for (const j of [-1, 1])
    at(
      p,
      0,
      0,
      () => {
        tile(
          p,
          brick,
          ink,
          [0, -4],
          [9, -3],
          [16, 0],
          [20, 4],
          [22, 9],
          [17, 7],
          [12, 9],
          [7, 7],
          [0, 9],
        )
        tile(p, rose, bark, [0, -4], [5, -3], [9, 1], [12, 8], [6, 7], [0, 9])
        p.line(2, -3, 7, 0, peach)
        p.line(8, 1, 11, 6, peach)
        p.line(9, -2, 15, 1, pink)
        seam(p, [1, 6], [10, 5], apricot, i)
        seam(p, [14, 5], [20, 7], peach, i)
        p.rect(12, 9, 1, 2, slate)
        p.rect(12, 9, 1, 1, honey)
        p.rect(22, 9, 1, 2, honey)
      },
      j < 0,
    )
  p.line(0, -3, 0, 8, honey)
  p.rect(-2, 6, 5, 2, honey)
  p.rect(0, 8, 1, 2, bone)
  disc(p, 0, -4, 2, ink, honey, bone)
}
export function scrap(p: Pixel, i: number) {
  const w = sway[i & 7],
    j = i & 7
  const still = i < 8,
    free = i >= 16,
    fold = i >= 24
  const { black, ink, port, grape, iris, lavender, mint } = k
  p.oval(0, 0, 10, 2, k.ink)
  if (!free || fold) at(p, fold ? 13 : -6, fold ? -35 : -41 + Math.sign(w), () => canopy(p, j, fold))
  for (const sign of [-1, 1]) {
    const x = sign * (still ? 3 : 4 + sway[j] * 2)
    const y = still ? -1 : Math.min(0, sign * sway[(j + 2) & 7]) - 1
    tile(p, black, grape, [sign - 2, -9], [sign + 2, -9], [x + 3, y], [x - 3, y])
  }
  at(p, 0, still ? Math.sign(w) : j % 4 === 2 ? -2 : 0, () => {
    const u = free && !fold ? 2 : 0
    tile(p, black, iris, [-6, -14], [-3, -16], [3, -16], [7, -6], [2, -4], [-7, -5])
    seam(p, [-6, -6], [6, -6], lavender, j, 2, 2)
    tile(p, ink, grape, [-1, -12], [-9, -12], [-14 + w, -17], [-13 + w, -13], [-17 + w, -11], [-3, -9])
    seam(p, [-14 + w, -12], [-4, -10], iris, j, 2, 1)
    thread(p, [4, -12], [8, -4], [11, -10 - u], iris)
    disc(p, 11, -10 - u, 2, iris, black)
    const d = fold ? 0 : -3
    tile(p, black, iris, [-5, -22], [-9 + w, -27 + d], [-8 + w, -31 + d], [-5 + w, -32 + d], [0, -24])
    tile(
      p,
      black,
      iris,
      [1, -25],
      [3, -30],
      [8, -31 + w],
      [12, -27 + w],
      [12, -25 + w],
      [6, -26 + w],
      [5, -22],
    )
    p.line(-7 + w, -30 + d, -5, -25, port)
    seam(p, [5, -30], [10, -27 + w], lavender, j)
    p.oval(0, -19, 10, 9, grape)
    p.oval(0, -19, 9, 8, black)
    p.line(-8, -23, -6, -25, iris)
    p.rect(-9, -22, 1, 4, iris)
    for (const x of [-4, 4]) {
      if (still && i === 6) p.rect(x - 2, -18, 4, 1, mint)
      else p.star(x + u, -19, 2, mint)
    }
    seam(p, [-5, -14], [6, -14], lavender, j, 1, 2)
    if (!free) {
      p.line(-6, -27, -6, -11, k.ochre)
      disc(p, -6, -12, 2, iris, ink)
    } else {
      disc(p, -7, -9 - w, 2, iris, black)
      if (!fold) {
        p.star(-16, -18 + w, 2, k.bone)
        p.star(13, -26 - w, 1, mint)
      }
    }
  })
}

export function inch() {
  const clips: Parameters<typeof sheet>[1] = {
    idle: [loop, 5],
    wait: [loop, 5],
    travel: [loop.map((n) => n + 8), 10],
    free: [loop.map((n) => n + 16), 10],
    fold: [loop.map((n) => n + 24), 8],
  }
  for (const dir of ['down', 'up', 'right']) {
    clips['idle.' + dir] = clips.idle
    clips['walk.' + dir] = clips.travel
    clips['run.' + dir] = clips.free
  }
  return sheet(
    {
      w: 60,
      h: 56,
      count: 32,
      columns: 8,
      paint(p, i) {
        at(p, 30, 53, () => scrap(p, i))
      },
    },
    clips,
  )
}
