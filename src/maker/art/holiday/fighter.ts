/** @file 小棠用折伞，小墨用围巾。武器与手共用落点，攻击轨迹按指令的准备和收招分段。 */
import {
  type Pixel,
  sheet,
  at,
  box,
  disc,
  tile,
  ink,
  navy,
  dark,
  slate,
  plum,
  bark,
  brick,
  coral,
  zest,
  amber,
  gold,
  lamp,
  ocean,
  teal,
  mint,
  ice,
} from './ink.ts'
import { head, skin } from './heads.ts'

type Point = [number, number]
function stroke(p: Pixel, a: Point, b: Point, c: string) {
  for (const d of [-1, 1]) {
    p.line(a[0] + d, a[1], b[0] + d, b[1], ink)
    p.line(a[0], a[1] + d, b[0], b[1] + d, ink)
  }
  p.line(...a, ...b, c)
}
function leg(p: Pixel, x: number, from: Point, shadow: boolean) {
  const ankle: Point = [x, 39]
  for (const i of [-1, 0, 1])
    stroke(p, [from[0] + i, from[1]], [ankle[0] + i, ankle[1]], shadow ? navy : slate)
  box(p, x - 3, 38, 7, 6, ink, shadow ? navy : brick)
  p.rect(x + 2, 40, 3, 4, ink)
  p.rect(x + 1, 40, 3, 2, shadow ? dark : coral)
  p.rect(x - 1, 39, 3, 2, shadow ? dark : zest)
  p.rect(x - 2, 42, 6, 1, shadow ? slate : bark)
}
function parasol(p: Pixel, x: number, y: number, shadow: boolean) {
  const main = shadow ? ocean : brick
  const light = shadow ? teal : coral
  const edge = shadow ? mint : gold
  at(p, x, y, () => {
    stroke(p, [-8, 0], [11, 0], edge)
    for (const d of [-1, 1]) {
      tile(p, main, ink, [0, d * 15], [1, d * 6], [0, 0], [11, 0], [10, d * 5], [5, d * 12])
      tile(p, light, ink, [0, d * 5], [0, 0], [10, 0], [7, d * 3])
      p.line(1, d * 13, 8, d * 6, edge)
      p.line(2, d * 4, 7, d * 2, edge)
    }
    disc(p, 10, 0, 2, ink, edge, lamp)
  })
}

function sleeve(p: Pixel, x: number, y: number, shadow: boolean) {
  tile(p, shadow ? dark : gold, ink, [-6, -2], [0, -4], [x + 1, y - 2], [x, y + 2], [-5, 3])
  p.line(-4, -2, x - 1, y - 1, shadow ? slate : lamp)
  disc(p, x + 1, y, 3, ink, shadow ? navy : skin, shadow ? dark : skin)
}
function extension(p: Pixel, from: Point, to: Point, shadow: boolean) {
  const [x, y] = from,
    [tx, ty] = to
  const r = Math.atan2(ty - y, tx - x)
  const pt = (a: number, b: number): Point => [
    Math.round(x + a * Math.cos(r) - b * Math.sin(r)),
    Math.round(y + a * Math.sin(r) + b * Math.cos(r)),
  ]
  if (shadow) {
    for (const s of [-1, 1]) {
      tile(
        p,
        amber,
        ink,
        pt(0, -1),
        pt(9, -2 + s),
        pt(12, 1 + s * 3),
        [tx, ty + s * 5],
        [tx - 1, ty + s * 2],
        pt(8, 1),
        pt(0, 1),
      )
      p.line(tx - 4, ty + s * 3, tx - 1, ty + s * 3, lamp)
    }
  } else {
    stroke(p, pt(-3, 0), to, plum)
    tile(p, brick, ink, pt(4, -4), pt(5, 4), to)
    p.line(...pt(6, -2), ...to, zest)
    p.line(...pt(6, 0), ...pt(11, 0), coral)
    p.line(...pt(5, -3), ...pt(5, 3), gold)
    disc(p, tx, ty, 1, amber, lamp)
  }
}
function coat(p: Pixel, shadow: boolean, n: number) {
  const a = shadow ? navy : amber,
    b = shadow ? dark : gold,
    s = shadow ? slate : coral
  tile(p, a, ink, [-6, -7], [4, -6], [6, 2], [7, 5], [4, 7], [-8, 8], [-12, 6], [-8, 2])
  p.rect(-5, -6, 8, 8, b)
  p.line(-10, 5, 3, 5, b)
  p.line(-9, 7, 4, 6, s)
  p.rect(3, -4, 1, 9, shadow ? ink : brick)
  if (shadow) {
    const d = [0, -1, 0, 2][n % 4]
    tile(p, amber, plum, [-3, -7], [-18, -10 + d], [-16, -6 + d], [-19, -4 + d], [-8, -3], [-3, -5])
    p.line(-14, -8 + d, -15, -5 + d, lamp)
  }
  p.oval(0, -6, 8, 3, ink)
  p.oval(0, -7, 8, 3, shadow ? amber : coral)
  p.rect(-3, -6, 9, 1, shadow ? gold : zest)
  p.rect(4, -5, 2, 2, shadow ? zest : teal)
}
function fighter(p: Pixel, n: number, shadow: boolean) {
  const swing = n >= 4 && n < 12 ? n - 4 : -1
  const wave = [0, -1, -2, -1][n % 4]
  const guard = n === 12,
    hit = n === 13 || n === 14,
    down = n === 15
  const cast = n >= 16 && n < 20,
    act = n >= 20 && n < 24,
    item = n === 24,
    win = n > 24
  const lean = swing >= 0 ? [0, -2, -5, -5, 5, 6, 4, 1][swing] : hit ? -3 : 0
  const duck = guard || hit ? 2 : down ? 6 : swing === 3 ? 3 : 0
  const x = 27 + lean,
    y = 27 + duck + (win ? -1 : 0) + wave
  const aim: Point[] = [
    [7, 0],
    [5, -4],
    [-4, -6],
    [-5, -6],
    [9, -5],
    [11, -1],
    [8, 1],
    [6, 2],
  ]
  const grip: Point =
    swing >= 0
      ? aim[swing]
      : win
        ? [6, -11]
        : guard
          ? [6, 1]
          : cast || item || act
            ? [9, -5 + wave]
            : hit || down
              ? [1, 4]
              : [3, 2]
  const tip: Point[] = [
    [24, -2],
    [17, -15],
    [-9, -23],
    [-16, -16],
    [18, -16],
    [24, 2],
    [22, 9],
    [21, 8],
  ]
  const [u, v] = grip
  p.oval(27, 43, 13, 1, ink)
  leg(p, 20 - Math.max(0, lean >> 1), [x - 4, y + 3], shadow)
  leg(p, 31 + Math.max(0, lean), [x + 3, y + 3], shadow)
  at(p, x, y, () => {
    coat(p, shadow, n)
    at(p, hit ? -4 : swing >= 4 ? 3 : 0, -22 + (down ? 5 : 0), () =>
      head(p, {
        side: !win,
        back: false,
        blink: hit || down || win || n === 3,
        shadow,
        sway: n % 2 ? -1 : 1,
      }),
    )
    if (guard) parasol(p, 13, 0, shadow)
    else if (swing >= 0 || n < 4) extension(p, grip, swing < 0 ? [20, 8] : tip[swing], shadow)
    if (cast) {
      for (let i = 0; i < 4; i++) {
        const r = n * 1.1 + (i * Math.PI) / 2
        const a = ~~(Math.cos(r) * 9),
          b = ~~(Math.sin(r) * 8)
        p.star(14 + a, -9 + b, (n % 2) + 1, i % 2 ? mint : ice)
      }
      disc(p, 14, -9, n - 13, ocean, teal, mint, lamp)
    }
    if (item) {
      box(p, 8, -13, 7, 10, ink, teal)
      p.star(11, -8, 2, lamp)
    }
    if (win || act) p.star(u + 3, v - 6, win ? 3 : n % 4, shadow ? gold : mint)
    if (swing === 4 || swing === 5) {
      const c = shadow ? gold : mint
      p.line(9, -23, 16, -19, c)
      p.line(16, -19, 22, -12, c)
      p.line(22, -12, 24, -4, c)
      p.line(16, -18, 21, -12, lamp)
      p.star(20, -14, 2, lamp)
    }
    sleeve(p, u, v, shadow)
    if (hit) p.star(-9, -9, n === 13 ? 4 : 2, amber)
  })
}
function actor(shadow: boolean) {
  return sheet(
    { w: 60, h: 46, count: 28, columns: 7, paint: (p, n) => fighter(p, n, shadow) },
    {
      idle: [[0, 1, 2, 1, 0, 1, 2, 1, 0, 3], 6],
      walk: [[0, 1, 2, 1], 9],
      attack: [[4, 5, 6, 7], 10, false],
      'attack.prepare': [[4, 5, 6, 7, 7, 8], 14, false],
      'attack.recover': [[9, 9, 10, 11, 0], 15, false, { 0: 'swing' }],
      guard: [[12], 1],
      hit: [[13, 14, 13, 14], 14, false],
      ko: [[15], 1],
      cast: [[16, 17, 18, 19], 8],
      act: [[20, 21, 22, 23], 8],
      item: [[24], 1],
      victory: [[25, 26, 27, 26], 7],
    },
  )
}
export const umbrella = () => actor(false)
export const scarf = () => actor(true)
