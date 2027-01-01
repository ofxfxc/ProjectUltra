/** @file 握点、针尖和红线分别跟随动作。判定格同时发出攻击标记和针尖闪光。 */
import { type Pixel, type Dot, k, at, tile, thread, disc, seam, sway } from './ink.ts'
type Stroke = [x: number, y: number, grip: Dot, tip: Dot, other: Dot]
const swipe: Stroke[] = [
  [0, 0, [9, -3], [24, -14], [6, -1]],
  [-2, 2, [6, 1], [24, -4], [9, -3]],
  [-3, 3, [-4, 4], [14, 4], [9, -5]],
  [-3, 3, [-10, 2], [-26, 6], [10, -5]],
  [-6, 2, [-14, -3], [-31, -7], [7, -3]],
  [-6, 2, [-16, -6], [-31, -16], [6, -1]],
  [-5, 1, [-17, -10], [-28, -25], [4, -1]],
  [-3, -1, [-16, -15], [-19, -33], [1, -1]],
  [2, -3, [9, -17], [21, -30], [-10, -3]],
  [7, -1, [19, -7], [39, -11], [-4, -1]],
  [9, 1, [20, 0], [38, 5], [0, 2]],
  [8, 2, [18, 2], [33, 10], [3, 3]],
  [5, 3, [17, 3], [33, 8], [4, 4]],
  [2, 1, [14, 1], [32, 2], [6, 2]],
  [1, 0, [12, -1], [30, -5], [6, 0]],
]
/** @brief 坐标原点在腰带处。出手前收针，出手后保留向前的惯性。 */
export function stitch(n: number): Stroke {
  const m = sway[n & 7]
  if (n < 4) return [0, n === 2 ? 1 : 0, [11, -1 - m], [27, -9 - m], [7, 0]]
  if (n < 19) return swipe[n - 4]
  if (n === 19) return [-3, 2, [12, 0], [14, -20], [9, -5]]
  if (n === 20 || n === 21) return [n === 20 ? -8 : -4, 1, [-12, 1], [-30, -4], [6, -6]]
  if (n === 22) return [-4, 6, [5, 5], [24, 6], [8, 5]]
  if (n < 31) return [1, -m, [14, -8 - m], [25, -23 - m], [10, -m]]
  if (n < 39) return [2, Math.abs(m), [13, -2 - m], [22, -13 - m], [9, -3]]
  if (n < 43) return [0, 1, [11, -m], [14, -8 - m], [9, -1]]
  const y = -[0, 2, 5, 4, 2, 0][n - 43]
  return [0, y, [12, -7 + y], [27, -21 + y], [-11, -8 + y]]
}

export function needle(p: Pixel, from: Dot, to: Dot, scale = 1) {
  const [x, y] = from,
    [u, v] = to
  const d = Math.max(1, Math.hypot(u - x, v - y))
  const dx = Math.round(((u - x) * 1.5 * scale) / d),
    dy = Math.round(((v - y) * 1.5 * scale) / d)
  tile(p, k.zinc, k.deep, [x + dy, y - dx], [x - dy, y + dx], [u, v])
  p.line(x, y, u, v, k.ice)
  const a = x - 3 * dx,
    b = y - 3 * dy
  p.line(x, y, a, b, k.ochre)
  disc(p, a, b, 2, k.bark, k.honey, k.port)
  p.rect(a, b - 1, 1, 1, k.bone)
  return [a, b] as const
}
export function billow(p: Pixel, n: number) {
  if (n < 11 || n > 15) return
  const { mint, jade, pool, ice } = k
  const stops: Dot[] = [
    [-24, -34],
    [-8, -41],
    [12, -39],
    [28, -30],
    [39, -13],
    [41, -1],
    [36, 10],
    [28, 11],
  ]
  const j = 2 + (n - 11)
  for (let i = 0; i < 3; i++) {
    const a = stops[Math.max(0, j - 2)],
      b = stops[j],
      c = stops[j + 1]
    const color = [pool, jade, ice][i]
    thread(p, [a[0] - i, a[1] + i], [b[0] - i, b[1] + i], [c[0] - i, c[1] + i], color)
  }
  p.star(stops[j][0], stops[j][1], 3, mint)
}
export function wield(p: Pixel, n: number, hand: Dot, tip: Dot) {
  const [x, y] = needle(p, hand, tip)
  const w = sway[(n + 2) & 7]
  if (n !== 22) {
    const tx = x - (n < 12 && n > 6 ? -8 : 12)
    const end = Math.min(y + 5, 4)
    thread(p, [x, y], [x - 8, y + 7 + w], [tx, end], k.rose)
    thread(p, [tx, end], [tx - 1, end - 4], [tx - 6, Math.min(7, end + 2 + w)], k.peach)
  }
  if (n >= 12 && n <= 14) p.star(...tip, 3, k.bone)
}
export function charm(p: Pixel, x: number, y: number, n: number) {
  const { ink, ochre, sun, bone, honey } = k
  at(p, x, y, () => {
    disc(p, 0, -4, 3, ink, ochre, bone)
    tile(p, ochre, ink, [-5, 2], [-3, -3], [0, -4], [3, -3], [5, 2], [2, 4], [-3, 4])
    p.oval(0, 0, 3, 3, honey)
    p.line(-2, -2, -3, 1, sun)
    p.rect(-2, -2, 2, 2, bone)
    p.line(-4, 2, 4, 2, k.bark)
    p.rect(-1, 1, 3, 3, k.bark)
    p.rect(-1, 0, 2, 1, ink)
    if (n % 3 === 0) p.star(4, -3, 2, bone)
  })
}
export function trade(p: Pixel, hand: Dot, item: boolean, w: number) {
  const [x, y] = hand,
    { ink, rose, brick, bone, peach, honey } = k
  at(p, x, y, () => {
    if (item) {
      tile(p, rose, ink, [-3, -1], [-5, -6], [-2, -11], [1, -11], [5, -7], [5, -3], [2, -1])
      p.rect(-1, -12, 3, 4, honey)
      p.line(-2, -8, -3, -5, peach)
      p.star(1, -6, 2, bone)
    } else {
      tile(p, bone, k.bark, [-3, -8], [10, -9], [10, -3], [-2, -2])
      p.line(6, -8, 6, -4, rose)
      seam(p, [0, -6], [8, -7], brick, 0, 2, 1)
      p.star(10, -9 + w, 2, bone)
    }
  })
}
