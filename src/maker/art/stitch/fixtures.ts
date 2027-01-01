/** @file 可独立摆放的柜子、线筒、热茶、存档星、脚踏板和出口指示。 */
import { type Pixel, k, at, box, tile, disc, seam, thread, sheet, loop, sway } from './ink.ts'
import { bobbin } from './stockroom.ts'
import { shade } from './glow.ts'
function chest(p: Pixel, n: number) {
  const { ink, teal, deep, pool, jade, mint, rust, honey, bone } = k
  const y = n ? -38 : -28
  tile(p, pool, ink, [-18, -16], [-19, y + 6], [-14, y], [14, y], [19, y + 6], [18, -16])
  box(p, -17, y + 4, 35, 11, deep, n ? ink : teal)
  p.rect(-13, y + 1, 27, 2, teal)
  p.rect(-16, y + 4, 33, 1, jade)
  p.rect(-9, y + 2, 15, 1, mint)
  if (n) {
    bobbin(p, -6, -13, 1)
    bobbin(p, 7, -12, 2)
  }
  box(p, -19, -16, 39, 16, k.black, deep)
  p.rect(-17, -14, 35, 12, pool)
  p.rect(-17, -13, 34, 2, teal)
  p.rect(-18, -16, 36, 1, jade)
  for (const j of [-1, 1]) {
    const x = 12 * j
    box(p, x - 2, y + 1, 6, -y - 1, ink, rust)
    p.rect(x - 1, y + 2, 2, -y - 6, honey)
    p.rect(x - 1, y + 5, 2, 5, bone)
    p.rect(x - 1, -8, 2, 4, k.ochre)
    box(p, x - 4, -4, 10, 4, ink, k.rind)
  }
  disc(p, 0, -13, 7, k.black, rust, honey, k.ochre)
  p.rect(-1, -13, 3, 4, k.rind)
  p.rect(-4, -17, 5, 1, k.bone)
  if (n) p.star(0, -15, 5, k.ice)
  else {
    p.rect(-1, -15, 3, 3, ink)
    p.rect(0, -12, 1, 2, ink)
  }
}
function teacup(p: Pixel, n: number) {
  const { ink, honey, bone, apricot, paper } = k
  p.oval(0, -3, 12, 4, ink)
  p.oval(0, -4, 11, 3, honey)
  p.oval(0, -4, 10, 2, bone)
  disc(p, 7, -9, 5, ink, bone, k.ochre, ink)
  tile(p, k.silver, ink, [-8, -14], [7, -14], [6, -6], [2, -4], [-4, -4], [-7, -8])
  p.rect(-6, -13, 10, 6, paper)
  p.oval(-1, -14, 8, 3, honey)
  p.oval(-1, -14, 7, 2, bone)
  p.oval(-1, -14, 6, 1, k.rind)
  p.line(-6, -14, 0, -15, apricot)
  p.rect(-3, -10, 4, 2, k.rose)
  for (const j of [-1, 1]) {
    const x = j * 3
    thread(p, [x, -17], [x + j * 4, -20], [x + sway[n], -25], k.silver)
    p.rect(x + sway[n] - j, -27, 1, 1, k.ice)
  }
}
function twinkle(p: Pixel, x: number, y: number, i: number) {
  const w = sway[i & 7] + 2
  p.star(x, y, w + 1, k.honey)
  p.star(x, y, Math.ceil(w / 2), k.paper)
}
function memory(p: Pixel, n: number) {
  const w = sway[n],
    q = sway[(n + 2) & 7]
  p.oval(0, -4, 13, 4, k.ink)
  p.oval(0, -5, 12, 3, k.rust)
  p.oval(0, -6, 10, 2, k.honey)
  p.oval(0, -7, 8, 2, k.bark)
  p.rect(-4, -12, 9, 5, shade.berry)
  p.rect(-3, -12, 2, 5, k.rust)
  p.oval(0, -12, 9, 2, k.rind)
  p.oval(0, -13, 9, 1, k.sand)
  at(p, 0, -27 + w, () => {
    for (const [i, color] of [k.rust, k.honey, k.sun, k.bone, k.paper].entries()) {
      const r = 11 - i,
        a = 4 - Math.floor(i / 2),
        rx = r + q
      tile(p, color, color, [0, -r], [-a, -a], [-rx, 0], [-a, a], [0, r], [a, a], [rx, 0], [a, -a])
    }
    p.star(0, 0, 5 + q, k.honey)
    p.star(0, 0, 4, k.bone)
  })
  twinkle(p, -13, -35 - w, n)
  twinkle(p, 14, -24 + q, n + 4)
}
function foot(p: Pixel, active: boolean) {
  const { ink, rind, honey, sand, teal, mint, pool, jade } = k
  box(p, -20, -16, 41, 17, ink, rind)
  box(p, -20, -18, 41, 17, ink, honey)
  box(p, -18, -17, 37, 14, rind, ink)
  box(p, -17, active ? -15 : -18, 35, 12, pool, active ? teal : shade.wool)
  for (const i of [0, 1]) seam(p, [-15, -14 + 5 * i], [15, -14 + 5 * i], active ? jade : k.rose, i, 2, 2)
  for (let i = 0; i < 3; i++) {
    const x = 8 * i - 8
    p.line(x - 3, -13, x, -10, active ? mint : sand)
    p.line(x + 3, -13, x, -10, active ? mint : sand)
  }
}
function marker(p: Pixel, n: number) {
  const d = sway[n]
  for (let j = 0; j < 2; j++)
    for (const i of [-1, 1]) {
      const x = 10 * i
      p.line(x, -11 + d + 2 * j, 0, -4 + d + 2 * j, j ? k.honey : k.bone)
    }
  p.star(0, -17 + d, 2, k.ice)
}
export function prop(p: Pixel, i: number) {
  const n = i & 7
  if (i < 26) p.oval(0, -1, i < 8 ? 16 : i < 24 ? 12 : 20, 2, k.black)
  if (i < 8) memory(p, n)
  else if (i < 16) {
    bobbin(p, 0, -6 + sway[n], 0, 14)
    thread(p, [3, -15 + sway[n]], [21, -6], [8, -3], k.peach)
    p.line(-10, -5, -3, -18, k.silver)
    disc(p, -3, -18, 2, k.rust, k.rose, k.bone)
    twinkle(p, 9, -20, n)
  } else if (i < 24) teacup(p, n)
  else if (i < 26) chest(p, i - 24)
  else if (i < 28) foot(p, i === 27)
  else marker(p, (n + 4) & 7)
}
export const notions = () =>
  sheet(
    {
      w: 48,
      h: 48,
      count: 36,
      columns: 9,
      paint(p, i) {
        at(p, 24, 45, () => prop(p, i))
      },
    },
    {
      idle: [loop, 7],
      thread: [loop.map((i) => 8 + i), 8],
      tea: [loop.map((i) => 16 + i), 6],
      box: [[24], 1],
      open: [[25], 1],
      plate: [[26], 1],
      pressed: [[27], 1],
      mark: [loop.map((i) => 28 + i), 6],
    },
  )
