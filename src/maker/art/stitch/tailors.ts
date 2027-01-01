/** @file 纸样间的两位裁缝。共用触发时机，出手、退场和独处分别绘制。 */
import { opponentClips, cue, type Cue } from '../performance.ts'
import { type Pixel, type Dot, k, at, disc, thread, facet, tile, sheet, sway } from './ink.ts'

export type Tailor = (p: Pixel, c: Cue) => void
export function pinhead(p: Pixel, x: number, y: number, bright = false) {
  disc(p, x, y, 4, k.ink, k.rust, k.rose, k.peach)
  p.rect(x - 2, y - 2, 2, 2, k.bone)
  if (bright) p.star(x, y, 6, k.ice)
}
export function joint(p: Pixel, from: Dot, to: Dot, size: number, ...colors: string[]) {
  for (const color of colors) {
    const r = size--
    for (let i = -r; i <= r; i++) {
      const dx = Math.round(Math.sqrt(r * r - i * i))
      for (let j = -dx; j <= dx; j++) p.line(from[0] + i, from[1] + j, to[0] + i, to[1] + j, color)
    }
  }
}
export function eye(p: Pixel, c: Cue, wide = false) {
  const { mint, ice, teal } = k
  if (c.hit) {
    p.line(-3, -2, 3, 2, k.bone)
    p.line(-3, 2, 3, -2, k.bone)
  } else if (c.sleep || c.blink) p.line(-3, 1, 2, 1, ice)
  else if (c.grin) {
    p.line(-3, 0, 0, -2, mint)
    p.line(0, -2, 2, 1, mint)
  } else {
    const y = c.alone ? 1 : -1
    p.oval(-1, y, wide ? 2 : 1, wide ? 4 : 3, mint)
    p.rect(-2, y - 1, 2, 2, ice)
    p.rect(-1, y + 2, 1, 2, teal)
    if (c.alone) p.line(-3, -2, 2, -4, k.ice)
  }
}
export function signs(p: Pixel, c: Cue) {
  if (c.hit) {
    p.star(-21 - sway[c.i], -21 + c.i, 5, k.bone)
    p.star(-30, -25, 2, k.rose)
  } else if (c.grin) {
    p.star(25, -23 + sway[c.i], 3, k.honey)
    p.star(31, -27, 1, k.bone)
  } else if (c.sleep) {
    const x = -26,
      y = -5 - c.i
    disc(p, x, y, c.i - 2, k.teal, k.night)
    p.rect(x - 1, y - 1, 2, 1, k.ice)
  }
}
/** @brief 房间里留存的是一帧可独立编辑的静物，不需要继续运行敌人的状态机。 */
function prism(p: Pixel, draw: Tailor) {
  const { deep, pool, teal, ice, jade, mint } = k
  tile(
    p,
    pool,
    ice,
    [-38, 18],
    [-32, -21],
    [-20, -35],
    [14, -40],
    [26, -33],
    [37, -2],
    [41, 19],
    [26, 37],
    [-29, 37],
  )
  facet(p, deep, [-35, 18], [-31, -17], [13, -37], [25, -30], [36, 7], [5, 35], [-25, 34])
  draw(p, cue(17))
  for (const sign of [-1, 1])
    at(
      p,
      0,
      0,
      () => {
        facet(p, teal, [26, -26], [38, 2], [39, 20], [28, 36], [16, 35], [32, 20])
        facet(p, jade, [35, 1], [37, 17], [31, 26])
        p.line(28, -19, 34, -1, mint)
      },
      sign < 0,
    )
  facet(p, jade, [-35, 31], [8, 36], [34, 27], [26, 37], [-29, 37])
  p.line(-34, 10, 12, -37, mint)
  p.line(-32, 10, 12, -34, ice)
  p.line(-18, 8, 17, -28, mint)
  p.line(8, 29, 34, 4, ice)
  p.star(-23, -21, 4, ice)
  p.star(21, 22, 4, ice)
  thread(p, [-30, 33], [3, 39], [29, 32], ice)
}
export function tailor(draw: Tailor) {
  return sheet(
    {
      w: 112,
      h: 88,
      columns: 11,
      count: 33,
      paint(p, n) {
        at(p, 56, 48, () => (n === 32 ? prism(p, draw) : draw(p, cue(n))))
      },
    },
    { ...opponentClips(), ice: [[32], 1] },
  )
}
