/** @file 纸样间的剪口。遮罩区和可补回的行走区域来自同一组格线。 */
import { type Pixel, at, k, seam, random, sheet, box, disc, loop, sway, thread } from './ink.ts'
import { wash } from './glow.ts'
const chalk = '#427578',
  rule = '#5e8d8e'
/** @brief 半开区间，以 24 单位格计，地图和图层共用。 */
const half = 2
export const slot = { a: 16 - half, b: 16 + half, top: 10, bottom: 14 }
const edge = slot.a * 12,
  end = slot.b * 12
const span = end - edge + 16
export const crossing = {
  x: edge + end,
  y: (slot.bottom * 12 + 1) * 2,
  w: span,
  h: (slot.bottom - slot.top) * 12 + 2,
}
export function across(col: number, row: number) {
  return col >= slot.a && col < slot.b && row >= slot.top && row < slot.bottom
}
function patch(p: Pixel, x: number, y: number, id: number) {
  const edges: [number, number][][] = [
    [
      [0, 14],
      [6, 4],
      [15, 0],
      [18, 7],
      [28, 11],
      [34, 5],
      [43, 9],
      [46, 30],
      [33, 39],
      [6, 37],
    ],
    [
      [0, 20],
      [17, 1],
      [46, 7],
      [54, 27],
      [23, 36],
      [19, 27],
      [7, 31],
    ],
    [
      [0, 7],
      [17, 0],
      [35, 2],
      [39, 16],
      [30, 30],
      [4, 20],
    ],
  ]
  const v = edges[id]
  at(
    p,
    x,
    y,
    () => {
      for (let i = 0; i < v.length; i++) seam(p, v[i], v[(i + 1) % v.length], rule, i)
      p.line(12, 16, 30, 21, chalk)
      p.line(12, 16, 16, 14, rule)
      p.line(12, 16, 15, 20, rule)
      p.rect(26, 12, 3, 3, '#203e51')
    },
    id === 1,
  )
}
function bench(p: Pixel, right: boolean) {
  const { black, deep, teal, honey, ochre, ice } = k
  box(p, 8, 85, edge - 8, 124, black, deep)
  box(p, 9, 91, edge - 11, 117, '#194452', '#1d5259')
  for (let x = 11; x < edge - 2; x += 12) p.rect(x, 96, 1, 104, '#255e64')
  for (let y = 96; y < 200; y += 12) p.rect(10, y, edge - 12, 1, '#30656b')
  for (let x = 13; x < edge - 9; x += 3) p.rect(x, 198, 1, x % 4 ? 3 : 6, x % 4 ? teal : ice)
  for (let y = 97; y < 196; y += 3) p.rect(11, y, y % 4 ? 4 : 7, 1, '#508987')
  box(p, 12, 201, edge - 13, 9, k.ink, '#6c463c')
  p.rect(13, 202, edge - 15, 2, ochre)
  for (let i = 14; i < edge - 2; i += 3) p.rect(i, 202, 1, i % 4 ? 2 : 4, honey)
  for (let x = 21; x < edge - 14; x += 24) disc(p, x, 206, 2, k.bark, k.rust, k.sand)
  if (right) {
    patch(p, 79, 103, 1)
    patch(p, edge - 78, 143, 0)
    patch(p, edge - 58, 98, 2)
  } else {
    patch(p, 78, 143, 1)
    patch(p, edge - 68, 102, 0)
    patch(p, edge - 68, 154, 2)
  }
  for (let y = 108; y < 201; y += 5) p.line(edge - 8, y, edge - 1, y - 2, deep)
  for (let i = 0; i < 2; i++) p.rect(edge - 7 + i * 4, 94, 1, 103, i ? k.honey : k.teal)
  for (let y = 101; y < 200; y += 12) disc(p, edge - 5, y, 3, k.ink, k.rust, k.honey, k.ink)
}
export function table(p: Pixel) {
  p.rect(0, 0, 384, 216, k.black)
  wash(p, edge - 7, 85, end - edge + 14, 130, [k.grape, k.night, k.black, k.ink])
  const r = random(212)
  for (let i = 0; i < 84; i++) {
    const x = edge - 4 + Math.floor((end - edge + 7) * r()),
      y = 90 + Math.floor(120 * r())
    if (i % 13 === 0) p.star(x, y, 2, k.mint)
    else p.rect(x, y, 1, 1, i % 4 ? k.iris : k.zinc)
  }
  for (const j of [0, 1]) at(p, j ? 383 : 0, 0, () => bench(p, !!j), !!j)
  p.c.light(210, 198, 210, 39, [-7, -29, -21])
  p.c.light(77, 113, 104, 77, [15, 6, 0])
  p.c.light(309, 119, 103, 68, [19, 6, -4])
}
/** @brief 独立的补片。脚底碰撞由同一通道上的地面覆盖层处理。 */
export function over(p: Pixel, n: number) {
  const w = sway[n]
  const { ink, teal, honey, sand, bone } = k
  for (let i = 0; i < slot.bottom - slot.top; i++) {
    const v = i * 12 + 1
    box(p, 4, v, span - 7, 12, ink, teal)
    box(p, 6, v + 1, span - 11, 9, k.bark, i % 2 ? '#8e384a' : '#97404d')
    seam(p, [6, v + 2], [span - 5, v + 2], k.apricot, i + 2 * n)
    seam(p, [6, v + 8], [span - 5, v + 8], k.honey, 2 * i - 2 * n + 20)
    for (const j of [0, 1]) {
      const y = j ? 1 : 10
      thread(p, [1, v + y], [span / 2 - 1, v + 5 + w], [span - 2, v + 11 - y], i % 2 ? honey : sand)
    }
    for (const x of [3, span - 4]) disc(p, x, v + 6, 3, ink, k.rust, honey, k.wine)
    p.star(span / 2 - 2 - w, v + 5, 2, bone)
  }
}
export const cuttingMat = () => sheet({ w: 384, h: 216, count: 1, paint: table }, { idle: [[0], 1] })
export const stitches = () =>
  sheet({ w: crossing.w, h: crossing.h, count: 8, columns: 4, paint: over }, { idle: [loop, 9] })
