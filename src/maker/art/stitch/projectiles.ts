/** @file 六种弹体和一枚可拾取的星。长针沿速度方向绘制，圆扣的四个孔随时间转动。 */
import { type Pixel, k, at, box, disc, tile, thread, seam, sheet, sway } from './ink.ts'
function tack(p: Pixel, n: number) {
  tile(p, k.zinc, k.ice, [-7, -2], [10, 0], [-7, 2])
  p.line(-6, 0, 10, 0, k.paper)
  p.rect(n * 3 - 4, -1, 3, 1, k.ice)
  disc(p, -7, 0, 4, k.bone, k.rust, k.rose, k.peach)
  p.rect(-9, -2, 2, 1, k.paper)
}
function button(p: Pixel, n: number, green = false) {
  disc(p, 0, 0, 9, k.paper, green ? k.jade : k.honey, green ? k.teal : k.rind, green ? k.pool : k.rose)
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * (n / 8 + i / 2)
    disc(p, Math.round(3 * Math.cos(a)), Math.round(3 * Math.sin(a)), 2, green ? k.mint : k.sand, k.ink)
  }
  p.line(-6, -5, -3, -7, k.bone)
}
function blade(p: Pixel, n: number) {
  const y = [1, 3, 5, 2][n]
  for (const j of [-1, 1]) {
    tile(p, j < 0 ? k.zinc : k.teal, k.ice, [-3, 0], [10, j * y], [2, 0])
    disc(p, -6, 4 * j, 4, k.bone, k.ochre, k.honey, k.deep)
  }
  disc(p, -1, 0, 2, k.bone, k.rust, k.paper)
}
function ribbon(p: Pixel, n: number) {
  const w = sway[n * 2] * 2
  box(p, -2, -2, 5, 5, k.rose, k.sand)
  for (const j of [-1, 1])
    at(
      p,
      0,
      0,
      () => {
        tile(p, k.mauve, k.light, [1, 0], [10, -6 + w], [8, w], [10, 6 + w], [1, 1])
        p.line(2, 0, 7, w, k.bone)
      },
      j < 0,
    )
}
function cotton(p: Pixel, n: number) {
  const q = sway[n * 2]
  box(p, -8, -6, 17, 13, k.paper, k.rose)
  for (let y = -5; y < 6; y += 2) p.line(-6, y, 7, y + 1, k.sand)
  for (const j of [-1, 1]) box(p, -9, -8 * j - 1, 19, 3, k.bone, k.ochre)
  seam(p, [q, -6], [q + 1, 6], k.paper, n, 2, 1)
  thread(p, [-8, -3], [-12, 2 + q], [-8, 11], k.peach)
}
function star(p: Pixel, i: number) {
  const w = [5, 3, 1, 3][i]
  tile(p, k.mint, k.ice, [0, -10], [2, -2], [w + 4, 0], [2, 2], [0, 10], [-2, 2], [-w - 4, 0], [-2, -2])
  p.star(0, 0, 5, k.teal)
  p.star(0, 0, 2, k.paper)
}
const frames = {
  tack,
  button,
  blade,
  ribbon,
  cotton,
  star,
  stud: (p, n) => button(p, n, true),
} satisfies Record<string, (p: Pixel, n: number) => void>
export type Shape = keyof typeof frames
export function findings() {
  const names = Object.keys(frames) as Shape[]
  const tags: Parameters<typeof sheet>[1] = { idle: [[0, 1, 2, 3], 6] }
  for (const [i, s] of names.entries())
    tags[s] = [[0, 1, 2, 3].map((j) => 4 * i + j), s === 'tack' ? 5 : 9]
  return sheet(
    {
      w: 24,
      h: 24,
      count: 4 * names.length,
      columns: 7,
      paint(p, n) {
        at(p, 12, 12, () => frames[names[Math.floor(n / 4)]](p, n % 4))
      },
    },
    tags,
  )
}
