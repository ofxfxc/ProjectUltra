/** @file 栈桥。按半开区间给出木板占据的格子，地图碰撞和像素图使用同一组区间。 */
import {
  type Pixel,
  sheet,
  box,
  random,
  ink,
  iris,
  plum,
  wine,
  bronze,
  gold,
  peach,
  red,
  ochre,
  apricot,
  butter,
  night,
  navy,
  blue,
  mint,
  jade,
  pool,
} from './ink.ts'

export const docks = ['market', 'gap', 'joined', 'stage'] as const
export type Dock = (typeof docks)[number]
type Span = [x: number, y: number, w: number, h: number]
const pier: Span = [1, 10, 30, 6],
  west: Span = [1, 10, 11, 6],
  east: Span = [20, 10, 11, 6],
  crossing: Span = [12, 12, 8, 3]
const stage: Span[] = [
  [9, 9, 14, 2],
  [1, 11, 30, 5],
]
const chart: Record<Dock, Span[]> = {
  market: [pier],
  gap: [west, east],
  joined: [west, east, crossing],
  stage,
}
export function plank(dock: Dock, x: number, y: number) {
  return chart[dock].some(([left, top, w, h]) => x >= left && x < left + w && y >= top && y < top + h)
}

const dry = ['#784052', '#804357', '#754255', '#824456', '#79435a', '#704157'],
  edge = ['#63354f', '#5c3453', '#643455'],
  grain = '#90515f',
  rim = '#b05a5a',
  cap = '#e27e5e'
function timber(p: Pixel, x: number, y: number, w: number, h: number) {
  const rnd = random(447 + x + y)
  const bottom = y + h
  // 梁下的短柱、交叉斜撑和水中倒影。
  for (let i = x + 9; i < x + w - 6; i += 36) {
    const hi = 10 + Math.floor(rnd() * 6)
    p.rect(i - 4, bottom + 1, 9, hi + 2, ink)
    p.rect(i - 2, bottom + 3, 6, hi, plum)
    p.rect(i - 2, bottom + 4, 5, 9, night)
    p.rect(i - 3, bottom + 10, 7, 1, bronze)
    if (i + 22 < x + w) {
      for (let j = 0; j < 4; j++) p.line(i + 4, bottom + 10 + j, i + 20, bottom + j, ink)
      p.line(i + 4, bottom + 10, i + 20, bottom + 1, iris)
    }
    p.rect(i - 6, bottom + hi + 2, 14, 1, blue)
    p.rect(i - 9, bottom + hi + 4, 10, 1, pool)
    p.rect(i + 3, bottom + hi + 5, 4, 1, navy)
  }
  box(p, x - 2, y - 1, w + 4, h + 11, ink, iris)
  p.rect(x, bottom, w, 4, wine)
  p.rect(x, bottom + 4, w, 1, bronze)
  p.rect(x, bottom + 6, w, 2, night)
  for (let u = x + 4; u < x + w - 6; u += 11) p.rect(u, bottom + 2, 4, 1, rim)
  for (let r = 0; r < h; r += 8) {
    for (let left = 0; left < w; ) {
      const q = Math.min(
        w - left,
        left === 0 ? 12 + Math.floor(rnd() * 5) * 7 : 25 + Math.floor(rnd() * 31),
      )
      const b = x + left,
        t = y + r
      const color = dry[Math.floor(rnd() * dry.length)]
      p.rect(b, t, q, 8, edge[(r / 8) % 3])
      if (q > 1) p.rect(b, t, q - 1, 7, color)
      if (q > 5) {
        p.rect(b + 1, t, q - 2, 1, grain)
        p.rect(b + 2, t + 2, 1, 1, plum)
        p.rect(b + q - 3, t + 4, 1, 1, plum)
        p.rect(b + 2, t + 3, 1, 1, grain)
        p.rect(b + q - 3, t + 5, 1, 1, grain)
      }
      if (q > 15) {
        for (let k = 0; k < 3; k++)
          p.rect(
            b + 5 + Math.floor(rnd() * (q - 15)),
            t + 2 + Math.floor(rnd() * 5),
            3 + Math.floor(rnd() * 7),
            1,
            k === 0 ? edge[0] : grain,
          )
      }
      left += q
    }
  }
  p.rect(x, y, w, 2, plum)
  p.rect(x, y, w, 1, cap)
  for (const a of [x - 1, x + w - 4]) {
    p.rect(a, y, 5, h, plum)
    p.rect(a + 1, y, 3, h, rim)
    p.rect(a + 1, y, 1, h, cap)
    for (let j = y + 3; j < bottom - 3; j += 12) p.rect(a + 2, j, 1, 2, plum)
  }
  p.rect(x, bottom - 3, w, 3, plum)
  p.rect(x, bottom - 3, w, 1, cap)
  for (const v of [x, x + w - 9]) {
    box(p, v, bottom - 4, 9, 9, ink, bronze)
    p.rect(v + 1, bottom - 3, 7, 2, ochre)
    p.rect(v + 3, bottom - 1, 3, 3, ink)
    p.rect(v + 3, bottom - 1, 2, 2, gold)
  }
}
function pontoon(p: Pixel, x: number, y: number, w: number, h: number) {
  for (let v = 0; v < w / 8; v++) {
    const u = x + v * 8
    p.rect(u, y, Math.min(8, x + w - u), h, night)
    p.rect(u, y + 1, Math.min(7, x + w - u), h - 2, bronze)
    p.rect(u, y + 1, Math.min(7, x + w - u), 1, gold)
    if (u + 7 > x + w) continue
    p.rect(u + 3, y + 3, 3, h - 7, ochre)
    p.rect(u + 1, y + 5, 2, 3, plum)
    p.rect(u + 1, y + h - 9, 2, 3, plum)
    p.rect(u + 4, y + 7, 1, Math.min(11, h - 9), apricot)
  }
  for (const yy of [y - 2, y + h - 2]) {
    p.rect(x, yy, w, 4, ink)
    p.rect(x, yy, w, 1, jade)
    p.rect(x, yy + 1, w, 1, pool)
    for (let u = x; u < x + w - 3; u += 16) p.rect(u + 1, yy, 3, 3, mint)
  }
  for (let u = x + 11; u < x + w - 3; u += 24) {
    for (let v = 0; v < 2; v++) {
      p.line(u + v, y + h / 2 - 4, u + v + 4, y + h / 2, butter)
      p.line(u + v + 4, y + h / 2, u + v, y + h / 2 + 4, butter)
    }
  }
}

export function boards() {
  return sheet(
    {
      w: 384,
      h: 120,
      count: 4,
      paint(p, i) {
        const dock = docks[i]
        for (const [x, y, w, h] of chart[dock]) {
          if (dock === 'joined' && x === crossing[0]) pontoon(p, x * 12, y * 12 - 96, w * 12, h * 12)
          else timber(p, x * 12, y * 12 - 96, w * 12, h * 12)
        }
        if (dock === 'stage') {
          // 祭台与横向长廊相接，不在可行走区域内画成断崖。
          p.rect(113, 32, 158, 15, plum)
          for (let j = 0; j < 3; j++) {
            p.rect(115, 32 + j * 5, 154, 4, bronze)
            p.rect(115, 32 + j * 5, 154, 1, peach)
          }
          p.rect(168, 32, 48, 15, wine)
          for (let j = 0; j < 3; j++) p.rect(168, 32 + j * 5, 48, 1, red)
          for (const x of [167, 169, 214, 216]) p.rect(x, 32, 1, 15, gold)
        }
      },
    },
    { idle: [[0], 1], gap: [[1], 1], joined: [[2], 1], stage: [[3], 1] },
  )
}
