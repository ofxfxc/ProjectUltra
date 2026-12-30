/** @file 夜市里的发光物。四帧逐格像素画，兼作发射器画笔和剧本动画素材。 */
import type { SpriteAsset } from '../../../author/index.ts'
import { strip } from '../strip.ts'
import {
  type Pixel,
  tile,
  facet,
  night,
  deep,
  sea,
  mint,
  ice,
  white,
  violet,
  gold,
  lemon,
  brass,
  pink,
  red,
  brick,
  paper,
} from '../iris/ink.ts'

const sky = '#5eacff',
  gleam = '#bad9ff',
  rose = '#ff6ea5',
  blush = '#ffd7ea'
const float = [0, 1, 0, -1]

function lantern(p: Pixel, t: number) {
  const a = float[t]
  p.line(7, 11, 7 + a, 15, brass)
  p.rect(7 + a, 13, 2, 3, lemon)
  p.oval(7, 7, 6, 5, lemon)
  p.oval(7, 7, 5, 4, red)
  p.oval(7, 7, 3, 4, t === 2 ? gold : pink)
  p.rect(5, 1, 6, 2, gold)
  p.rect(5, 11, 6, 2, gold)
  p.rect(6, 1, 4, 1, white)
  p.rect(5, 12, 6, 1, brass)
  p.star(7, 7, t === 2 ? 3 : 2, lemon)
}
function sprat(p: Pixel, t: number) {
  const a = float[t]
  tile(p, sky, mint, [6, 8], [0, 4 + a], [1, 8 + a], [0, 12 + a])
  tile(p, sea, mint, [5, 7], [6, 3 - a], [10, 6])
  p.oval(9, 8, 6, 3, ice)
  p.oval(9, 8, 5, 2, mint)
  p.rect(8, 9, 5, 2, white)
  p.rect(11, 7, 2, 2, night)
  p.rect(6, 7, 1, 2, deep)
  p.line(9, 8, 6, 11 - a, sea)
  p.line(9, 9, 7, 12 - a, ice)
}
function token(p: Pixel, t: number) {
  const r = [5, 4, 1, 4][t]
  p.oval(8, 8, r + 1, 6, brass)
  p.oval(7, 7, r + 1, 6, lemon)
  p.oval(7, 7, r, 5, gold)
  if (r > 1) {
    p.oval(7, 7, r - 1, 4, brass)
    p.star(7, 7, r === 5 ? 3 : 2, lemon)
    p.star(t === 3 ? 11 : 3, 4, 1, white)
  } else p.rect(6, 3, 1, 5, white)
}
function blossom(p: Pixel, t: number) {
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2 + (t * Math.PI) / 10
    const x = Math.round(7.5 + Math.cos(a) * 4.4),
      y = Math.round(7.5 + Math.sin(a) * 4.4)
    p.oval(x, y, 3, 3, blush)
    p.oval(x, y, 2, 2, rose)
    p.line(7, 7, x, y, brick)
  }
  p.oval(7, 7, 2, 2, lemon)
  p.rect(7, 7, 2, 2, gold)
  p.rect(6, 6, 1, 1, white)
}
function comet(p: Pixel, t: number) {
  const a = float[t]
  tile(p, violet, gleam, [0, 7], [12, 4], [15, 7], [12, 10])
  facet(p, sky, [3, 7], [11, 6], [14, 7], [11, 8])
  p.star(11, 7, 3 + a, white)
  p.line(1, 4 - a, 4, 4 - a, gleam)
  p.line(3, 11 + a, 6, 11 + a, sky)
}
function bubble(p: Pixel, t: number) {
  p.oval(7, 7, 6, 6, ice)
  p.oval(7, 7, 5, 5, sky)
  p.oval(7, 8, 4, 4, deep)
  p.oval(7, 8, 3, 3, sea)
  p.rect(5, 3, 4, 1, white)
  p.rect(4, 4, 2, 2, white)
  p.line(9, 10, 11, 8, ice)
  p.star(7 + float[t], 7, t === 1 ? 2 : 1, mint)
}
function ticket(p: Pixel, t: number) {
  p.rect(1, 3, 14, 10, lemon)
  p.rect(2, 4, 12, 8, red)
  p.rect(3, 5, 10, 6, brick)
  p.rect(10, 4, 1, 8, paper)
  p.star(6, 8, 2, gold)
  p.c.clearRect(1, 7, 2, 2)
  p.c.clearRect(13, 7, 2, 2)
  const u = t * 3 + 2
  p.line(u + 2, 4, u - 1, 11, lemon)
}
function drop(p: Pixel, t: number) {
  const a = float[t]
  tile(p, sky, ice, [3, 9], [8, 0], [12, 9])
  p.oval(7, 10, 5, 5, ice)
  p.oval(7, 10, 4, 4, deep)
  p.oval(7, 9, 4, 4, sky)
  p.line(7, 3, 8, 5, sky)
  p.oval(7, 10, 3, 2, mint)
  p.rect(5, 7 + a, 2, 2, white)
  p.line(7, 13, 9, 12, ice)
}

/** @brief 同一根竹签上的三种口味。错开转头、鼓腮和眨眼。 */
function sweet(p: Pixel, t: number, k: number) {
  const w = t === 3 ? 7 : 6
  const y = t === 3 ? 9 : 8
  const rim = [brick, brass, deep][k]
  const body = [rose, lemon, mint][k]
  const cheek = [white, pink, gleam][k]
  const light = [blush, paper, ice][k]
  p.oval(7, y, w, 14 - y, rim)
  p.oval(7, y - 1, w, 14 - y, body)
  p.oval(6, y - 2, w - 2, 12 - y, light)
  p.rect(4, y - 5, 3, 1, white)
  const dx = float[(t + k) % 4]
  for (const x of [4 + dx, 9 + dx]) {
    if ((t + k) % 4 === 2) p.rect(x - 1, y, 3, 1, night)
    else p.rect(x, y - 1, 1, 2, night)
    p.rect(x - 1, y + 1, 2, 1, cheek)
  }
  p.rect(6 + dx, y + 1, 2, 1, rim)
  if (k === 1) p.oval(7, y - 4, 2, 1, gold)
  if (k === 2) tile(p, mint, sea, [6, y - 5], [7, y - 8], [11, y - 8], [9, y - 5])
  if (k === 0) p.star(11, y - 3, 1, paper)
}

function drum(p: Pixel, t: number) {
  const a = [-1, 0, 1, 0][t]
  p.oval(7, 10, 7, 4, brick)
  p.rect(0, 5, 15, 6, brick)
  p.rect(1, 5, 13, 6, red)
  p.rect(3, 9, 8, 3, pink)
  for (const x of [2, 6, 10]) {
    p.line(x, 9, x + 2, 12, brass)
    p.line(x + 2, 12, x + 3, 9, lemon)
  }
  p.oval(7, 6 + a, 7, 3, brass)
  p.oval(7, 5 + a, 7, 3, gold)
  p.oval(7, 5 + a, 6, 2, lemon)
  p.oval(7, 5 + a, 5, 2, paper)
  p.oval(7, 5 + a, 3 + a, 1, brick)
  p.star(8, 4 + a, 1 - a, white)
}
const motifs = {
  lantern,
  sprat,
  token,
  blossom,
  comet,
  bubble,
  ticket,
  drop,
  berry: (p: Pixel, t: number) => sweet(p, t, 0),
  mochi: (p: Pixel, t: number) => sweet(p, t, 1),
  matcha: (p: Pixel, t: number) => sweet(p, t, 2),
  drum,
}
export const glintTags = Object.keys(motifs) as (keyof typeof motifs)[]
let cache: SpriteAsset | undefined
/** @brief 所有使用位置共享一张小图集。只有选中其中的动作才会写进作品。 */
export function glints() {
  const tags = Object.fromEntries(
    glintTags.map((key, i) => [
      key,
      [[0, 1, 2, 3].map((n) => 4 * i + n), key === 'token' ? 9 : 7] as [number[], number],
    ]),
  )
  return (cache ??= strip(
    {
      w: 16,
      h: 16,
      count: glintTags.length * 4,
      columns: 8,
      paint(p, n) {
        motifs[glintTags[n >> 2]](p, n % 4)
      },
    },
    tags,
    'Whalelight Fair · ProjectUltra / MIT',
  ))
}
