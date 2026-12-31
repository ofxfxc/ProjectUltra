/** @file 行走、挥动道具和战斗共用的关节点。手脚由独立端点驱动，不用整体旋转替代落脚。 */
import {
  type Pixel,
  disc,
  box,
  facet,
  tile,
  at,
  ink,
  tar,
  navy,
  indigo,
  mauve,
  lilac,
  pine,
  bay,
  reef,
  teal,
  mint,
  ice,
  sky,
  blue,
  wine,
  red,
  flare,
  brick,
  gold,
  amber,
  glow,
  cream,
  white,
  rust,
} from './ink.ts'
import { type Actor, type Gaze, wool, honey } from './cast.ts'

export type Point = [number, number]
const fabrics = {
  pip: [navy, blue, sky, red, cream],
  awl: [bay, pine, teal, gold, glow],
  lumen: [pine, reef, mint, amber, ice],
  mole: [navy, indigo, lilac, brick, red],
}
export function stitch(p: Pixel, from: Point, to: Point, r: number, colour: string) {
  const [a, b] = from,
    [x, y] = to,
    n = Math.max(1, Math.abs(a - x), Math.abs(b - y))
  for (let i = 0; i <= n; i++) p.oval(a + ((x - a) * i) / n, b + ((y - b) * i) / n, r, r, colour)
}
export function shoe(p: Pixel, who: Actor, from: Point, to: Point, side: boolean, far = false) {
  const [x, y] = to,
    j = side ? 1 : Math.sign(x)
  const [base, coat] = fabrics[who]
  stitch(p, from, to, 2, ink)
  stitch(p, from, to, 1, far ? tar : coat)
  p.oval(x + j, y, 3, 2, ink)
  p.rect(x + j - 2, y - 1, 5, 2, far ? tar : base)
  p.rect(x - 1, y - 2, 3, 1, far ? base : who === 'awl' ? amber : mauve)
  p.rect(x + j * 2, y, 2, 1, far ? navy : who === 'pip' ? sky : gold)
}
export function glove(p: Pixel, who: Actor, from: Point, to: Point, far = false) {
  const [x, y] = to,
    [base, cloth, lit, rim, silk] = fabrics[who]
  stitch(p, from, to, 3, ink)
  stitch(p, from, to, 2, far ? base : cloth)
  if (!far) p.line(from[0] - 1, from[1], x - 1, y - 1, lit)
  disc(p, x, y, 3, ink, far ? base : rim, far ? lit : silk)
  p.rect(x, y - 1, 2, 1, far ? cloth : white)
}
export function coat(p: Pixel, who: Actor, angle: Gaze['angle']) {
  const [base, cloth, lit, trim, silk] = fabrics[who]
  const back = angle === 'up',
    side = angle === 'right',
    w = who === 'mole' ? 9 : who === 'lumen' ? 5 : 6
  tile(p, base, ink, [-w + 2, -4], [w - 2, -4], [w, 7], [w - 1, 10], [0, 9], [-w + 1, 10], [-w - 1, 7])
  facet(p, cloth, [-w + 3, -4], [w - 2, -4], [w - 1, 7], [0, 7], [-w + 1, 8])
  p.rect(-w + 2, 3, 1, 4, lit)
  p.rect(-w + 1, 6, w * 2 - 2, 2, ink)
  p.rect(-w + 1, 6, w * 2 - 2, 1, base)
  if (!back) {
    const center = side ? 3 : 0
    p.line(center, 1, center, 8, base)
    p.rect(center - 1, 6, 3, 2, gold)
    p.rect(center - 1, 6, 1, 1, cream)
    p.rect(center + 1, 3, 1, 1, silk)
    if (who === 'pip' || who === 'mole') {
      p.line(-w + 2, 0, w - 2, 6, base)
      p.line(-w + 2, 1, w - 2, 7, amber)
    }
    if (who === 'awl') box(p, -4, 2, 5, 3, bay, honey)
  }
  if (back && who === 'awl') {
    p.oval(0, 9, 3, 2, ink)
    p.oval(0, 8, 2, 2, wool)
    p.rect(-4, 0, 2, 6, bay)
    p.rect(2, 0, 2, 6, bay)
  }
  if ((side || back) && who === 'mole') {
    const x = side ? -13 : -7
    box(p, x, -3, 13, 14, ink, wine)
    box(p, x + 1, -1, 11, 6, brick, red)
    p.rect(x + 6, -2, 2, 12, rust)
    p.rect(x + 5, 2, 4, 3, gold)
  }
  p.oval(0, -2, w + 1, 3, ink)
  p.oval(0, -2, w, 2, trim)
  p.rect(1 - w, -2, w * 2 - 3, 1, silk)
  p.rect(w - 4, -1, 3, 2, silk)
}
/** @brief 燕尾巾或透光的鞘翅使用单独的相位。 */
export function tails(p: Pixel, who: Actor, f: Gaze) {
  const side = f.angle === 'right',
    back = f.angle === 'up'
  const s = f.swing
  if (who === 'lumen') {
    for (const sign of [-1, 1]) {
      if (side && sign > 0) continue
      at(
        p,
        0,
        0,
        () => {
          tile(p, teal, ink, [2, -1], [12, -7 - s], [15, -6 - s], [13, 1], [5, 4])
          facet(p, ice, [3, 0], [12, -6 - s], [14, -5 - s], [10, -1], [4, 2])
          tile(p, reef, ink, [3, 2], [10, 2], [13, 6 + s], [10, 8], [4, 6])
          p.line(5, 3, 10, 4 + s, mint)
        },
        sign < 0,
      )
    }
    if (back) {
      disc(p, 0, 4, 5, bay, reef, teal, mint, ice, white)
    }
  } else if (who === 'pip') {
    if (side) {
      tile(
        p,
        brick,
        ink,
        [-3, -3],
        [-11, -1],
        [-18, 1 + s],
        [-15, 4 + s],
        [-17, 6 + s],
        [-11, 4],
        [-3, 1],
      )
      p.line(-6, -1, -16, 2 + s, flare)
      p.rect(-13, 1, 2, 3, gold)
    } else {
      tile(p, red, ink, [-3, -2], [-8, 2], [-11 + s, 10], [-7 + s, 8], [-5, 2], [0, -1])
      p.line(-6, 2, -9 + s, 7, flare)
    }
  }
}
