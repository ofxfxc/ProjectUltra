/** @file 候梯厅的小物件。小风车记录旅程，黄色邮筒可寄取热茶。 */
import {
  type Pixel,
  sheet,
  disc,
  tile,
  box,
  at,
  tick,
  ink,
  navy,
  dark,
  slate,
  wet,
  pearl,
  ice,
  plum,
  bark,
  brick,
  coral,
  zest,
  peach,
  amber,
  gold,
  lamp,
  white,
  forest,
  ocean,
  lake,
  teal,
  mint,
} from './ink.ts'

function foot(p: Pixel, x: number, y: number, w: number) {
  p.oval(x, y, w + 2, 2, ink)
  box(p, x - w, y - 5, w * 2 + 1, 6, ink, slate)
  p.rect(x - w + 1, y - 4, w * 2 - 1, 1, pearl)
  p.rect(x - w + 1, y - 2, w * 2 - 1, 2, dark)
  for (const s of [-1, 1]) p.rect(x + s * (w - 3), y - 3, 2, 2, wet)
}
function windmill(p: Pixel, i: number) {
  const x = 32,
    y = 20
  foot(p, x, 57, 13)
  box(p, 29, 16, 7, 38, ink, forest)
  p.rect(31, 25, 4, 25, ocean)
  p.rect(33, 25, 1, 25, lake)
  box(p, 23, 37, 19, 15, ink, bark)
  box(p, 24, 38, 17, 11, plum, brick)
  p.rect(25, 39, 15, 1, zest)
  // 封口信笺
  box(p, 26, 40, 13, 8, ink, gold)
  p.line(27, 41, 32, 44, brick)
  p.line(37, 41, 32, 44, brick)
  p.rect(31, 43, 3, 2, coral)
  for (let d = 0; d < 4; d++) {
    const a = ((i + d * 8) * Math.PI) / 16
    const right = Math.cos(a),
      down = Math.sin(a)
    const pt = (u: number, v: number): [number, number] => [
      x + Math.round(u * right - v * down),
      y + Math.round(u * down + v * right),
    ]
    tile(p, [amber, coral, teal, ice][d], navy, pt(0, 0), pt(9, -7), pt(15, 0), pt(6, 5))
    tile(p, [gold, peach, mint, white][d], plum, pt(1, 0), pt(15, 0), pt(6, 5))
  }
  disc(p, x, y, 5, ink, coral, amber, lamp)
  p.star(x, y, 2, white)
  const [u, v] = [
    [18, 9],
    [48, 27],
    [16, 35],
    [43, 4],
  ][i % 4]
  p.star(u, v, i % 2 ? 1 : 2, lamp)
}
function mailbox(p: Pixel, open: boolean) {
  foot(p, 32, 57, 14)
  box(p, 26, 42, 13, 12, ink, plum)
  p.rect(28, 45, 2, 7, bark)
  p.rect(31, 45, 4, 7, brick)
  disc(p, 32, 30, 14, ink, plum, brick, zest, peach)
  box(p, 18, 29, 29, 19, ink, brick)
  p.rect(19, 26, 26, 20, brick)
  p.rect(21, 25, 22, 20, coral)
  p.rect(39, 26, 3, 19, zest)
  p.rect(24, 21, 16, 5, zest)
  box(p, 16, 25, 33, 6, ink, bark)
  p.rect(17, 26, 31, 2, peach)
  p.rect(18, 27, 29, 1, zest)
  box(p, 22, 32, 21, 11, plum, open ? ink : amber)
  if (!open) {
    p.rect(23, 33, 19, 2, gold)
    p.rect(25, 35, 15, 3, plum)
    p.rect(27, 38, 10, 3, lamp)
    p.rect(29, 38, 5, 1, zest)
  } else {
    p.rect(25, 34, 15, 2, bark)
    p.rect(22, 42, 21, 4, ink)
    p.rect(22, 42, 21, 2, amber)
  }
  box(p, 42, 15, 3, 16, ink, bark)
  if (!open) {
    box(p, 42, 13, 12, 8, ink, teal)
    p.rect(44, 14, 9, 1, mint)
  } else box(p, 44, 21, 8, 12, ink, ocean)
  p.rect(27, 18, 10, 1, gold)
}
function drink(p: Pixel, n: number) {
  p.oval(32, 57, 8, 2, ink)
  at(p, 32, 43 + [0, -1, -2, -1][n], () => {
    box(p, -6, -3, 13, 15, ink, lake)
    p.rect(-5, -2, 11, 2, ice)
    p.rect(-4, 1, 3, 8, teal)
    p.rect(4, 0, 1, 9, forest)
    p.rect(-5, 9, 11, 2, pearl)
    p.star(0, 4, 3, gold)
    p.star(n % 2 ? -9 : 7, -7, n % 2 ? 1 : 2, lamp)
  })
}
function arrow(p: Pixel, x: number, y: number, color: string) {
  for (let u = 0; u < 7; u++) {
    p.rect(x + u, y - 6 + u, 3, 3, color)
    p.rect(x + u, y + 6 - u, 3, 3, color)
  }
}
function sign(p: Pixel, i: number) {
  const lit = i > 0
  foot(p, 31, 57, 12)
  box(p, 28, 20, 7, 33, ink, plum)
  p.rect(32, 33, 2, 19, brick)
  p.rect(32, 37, 2, 10, coral)
  box(p, 13, 14, 38, 23, ink, lit ? teal : slate)
  p.rect(14, 15, 36, 1, lit ? mint : pearl)
  box(p, 15, 16, 34, 19, forest, navy)
  for (const n of [0, 1]) arrow(p, 22 + n * 10, 24, lit ? (n === i - 1 ? lamp : teal) : wet)
  for (const u of [17, 46]) p.rect(u, 18, 1, 1, pearl)
}
function podium(p: Pixel) {
  foot(p, 32, 57, 15)
  box(p, 24, 30, 17, 24, ink, navy)
  p.rect(27, 33, 10, 19, plum)
  for (let x = 28; x < 38; x += 3) p.rect(x, 36, 2, 11, brick)
  tile(p, bark, ink, [18, 23], [46, 23], [50, 37], [14, 37])
  p.rect(16, 34, 32, 2, zest)
  box(p, 21, 24, 23, 10, plum, lamp)
  for (let y = 26; y < 33; y += 3) p.rect(24, y, y === 26 ? 15 : 9, 1, coral)
  p.line(43, 30, 51, 15, ink)
  p.line(44, 30, 52, 15, ink)
  p.line(45, 28, 51, 17, amber)
  p.star(50, 14, 2, mint)
}
export const fixtures = () =>
  sheet(
    {
      w: 64,
      h: 60,
      count: 18,
      columns: 6,
      paint(p, i) {
        if (i < 8) windmill(p, i)
        else if (i < 10) mailbox(p, i === 9)
        else if (i < 14) drink(p, i - 10)
        else if (i < 17) sign(p, i - 14)
        else podium(p)
      },
    },
    {
      idle: [tick, 9],
      mail: [[8], 1],
      open: [[9], 1],
      tea: [[10, 11, 12, 13], 6],
      dark: [[14], 1],
      arrows: [[15, 16], 4],
      desk: [[17], 1],
    },
  )
