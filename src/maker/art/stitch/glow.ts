/** @file 定向灯光与靛色暮光。底图一次性烘焙，活动灯火用叠加图集。 */
import { type Pixel, k, at, disc, box, tile, random, thread } from './ink.ts'
export const shade = {
  coal: '#120e21',
  seam: '#2c1833',
  lilac: '#442549',
  wool: '#562441',
  berry: '#752b46',
  red: '#9e3b4a',
  stove: '#bc5941',
  clay: '#d17a50',
  floor: '#301d3b',
  low: '#432643',
  mid: '#573048',
  rim: '#764157',
  high: '#98545e',
  raisin: '#431e35',
} as const
/** @brief 按渐变线取样，方便重现同一天空在窗外和房顶的颜色。 */
export function wash(p: Pixel, x: number, y: number, w: number, h: number, colors: readonly string[]) {
  const stops = colors.map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)))
  for (let j = 0; j < h; j++) {
    const n = (j * (stops.length - 1)) / h
    const f = Math.floor(n),
      t = n - f
    const rgb = stops[f].map((v, i) =>
      Math.round(v + (stops[f + 1][i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    p.rect(x, y + j, w, 1, '#' + rgb.join(''))
  }
}
export function gas(p: Pixel, x: number, y: number, w = 0, cord = true) {
  const { ink, brick, rust, ochre, honey, apricot, sand, bone, paper } = k
  if (cord) {
    p.rect(x - 1, 0, 3, y, ink)
    p.rect(x, 0, 1, y, shade.stove)
    for (let j = 4; j < y - 3; j += 8) p.rect(x, j, 1, 2, apricot)
  }
  at(p, x, y, () => {
    disc(p, 0, 2, 4, ink, brick, honey, rust)
    box(p, -5, 2, 11, 5, ink, rust)
    p.rect(-3, 3, 7, 1, sand)
    tile(p, rust, ink, [-7, 7], [-4, 5], [4, 5], [7, 7], [8, 16], [4, 20], [-5, 20], [-8, 16])
    p.oval(0, 12, 6, 7, ochre)
    p.oval(0, 12, 5, 7, honey)
    p.oval(0, 12, 5, 5, sand)
    p.oval(-1, 12 + w, 4, 5, bone)
    p.oval(-1, 13 + w, 3, 4, paper)
    p.rect(-5, 8, 11, 1, sand)
    p.rect(-6, 12, 13, 1, apricot)
    p.rect(-5, 16, 11, 1, sand)
    box(p, -5, 19, 11, 4, ink, brick)
    p.rect(-3, 20, 7, 1, honey)
    p.rect(-1, 23, 3, 2, rust)
    p.rect(0, 24, 1, 5, k.rose)
    p.line(0, 28, w, 31, apricot)
  })
}
/** @brief 按用途裁下的背景带。窗后只有有限几个光窗，远景不跟着人物闪烁。 */
export function evening(p: Pixel, x: number, y: number, w: number, h: number, seed = 9) {
  const r = random(seed)
  wash(p, x, y, w, h, ['#172248', '#31417c', '#6656a4', '#cd699e', '#ffac80'])
  for (let i = 0; i < Math.round(w * 0.5); i++) {
    const u = x + 2 + Math.floor(r() * (w - 5)),
      v = y + Math.floor(2 + r() * h * 0.68)
    if (i % 13 === 1) p.star(u, v, 2, k.ice)
    else p.rect(u, v, 1, 1, i % 4 ? k.zinc : k.paper)
  }
  for (let i = 0; i < Math.floor(w * 0.26); i++) {
    const dw = 3 + Math.floor(r() * 13)
    p.rect(x + r() * (w - dw), y + h * (0.46 + r() * 0.32), dw, 1, i % 5 ? '#ca78b3' : k.light)
  }
}
export function cable(p: Pixel, x: number, y: number, w: number, drop: number) {
  thread(p, [x, y], [x + w / 2, y + drop * 2], [x + w, y], k.black)
  for (let j = 1; j < 7; j++) {
    const f = j / 7,
      u = Math.round(x + w * f),
      v = Math.round(y + 4 * drop * f * (1 - f))
    p.rect(u, v, 1, 4, shade.seam)
    disc(p, u, v + 4, 2, j % 2 ? k.brick : k.pool, j % 2 ? k.apricot : k.jade, k.ice)
  }
}
