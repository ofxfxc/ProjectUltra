/** @file 会回声的木桥。鞋底和爪印同时编码了脚步来源，明暗切换对应两次落脚。 */
import {
  type Pixel,
  at,
  tile,
  facet,
  disc,
  box,
  sheet,
  ink,
  night,
  plum,
  wine,
  maroon,
  scarlet,
  red,
  apricot,
  peach,
  bronze,
  gold,
  butter,
  light,
  white,
  navy,
  pool,
  bay,
  jade,
  mint,
  sky,
  ice,
} from './ink.ts'

function paw(p: Pixel, color: string) {
  p.oval(-3, 2, 4, 3, color)
  p.oval(3, 2, 4, 3, color)
  p.oval(0, 0, 4, 3, color)
  for (const [x, y] of [
    [-8, -2],
    [-3, -6],
    [3, -6],
    [8, -2],
  ]) {
    p.oval(x, y, 2, 2, color)
  }
}

function boots(p: Pixel, color: string) {
  for (const s of [-1, 1]) {
    const x = 4 * s,
      y = -1 + 2 * s
    p.oval(x, y - 2, 2, 3, color)
    p.rect(x - 2, y, 5, 2, color)
    p.rect(x - 2, y + 3, 5, 2, color)
  }
}

function print(p: Pixel, kit: boolean, on: boolean, k: number) {
  const main = kit ? jade : red
  const shade = kit ? pool : maroon
  const glow = kit ? mint : butter
  const rim = on ? glow : main
  p.oval(0, 2, 21, 12, ink)
  p.oval(0, 2, 20, 11, shade)
  p.oval(0, 0, 21, 12, ink)
  p.oval(0, 0, 20, 11, rim)
  p.oval(0, 0, 18, 10, on ? white : bronze)
  p.oval(0, 0, 17, 9, on ? main : shade)
  p.oval(0, 0, 15, 8, on ? glow : kit ? navy : night)
  for (const x of [-18, 18]) disc(p, x, 0, 2, ink, rim, light)
  const stamp = kit ? paw : boots
  stamp(p, on ? shade : glow)
  if (!on) {
    p.line(-7, -10, 7, -10, glow)
    p.line(-6, 10, 6, 10, glow)
    const x = k < 2 ? -13 : -10 - k
    p.star(x, -8, 1 + Number(k === 0), white)
  } else
    for (let i = 0; i < 3; i++) {
      const a = (k + i * 3) % 4
      p.star(-16 + i * 16, -11 - 3 * a, a > 1 ? 1 : 2, kit ? ice : light)
    }
}

function drum(p: Pixel, k: number) {
  p.oval(0, 20, 24, 4, ink)
  for (const flip of [false, true]) {
    at(
      p,
      0,
      0,
      () => {
        tile(p, bronze, ink, [11, 2], [18, 20], [11, 20], [5, 4])
        p.line(11, 6, 15, 17, peach)
        box(p, 10, 17, 10, 4, ink, maroon)
        p.line(11, 18, 17, 18, gold)
      },
      flip,
    )
  }
  const top = -7
  p.oval(0, top, 22, 19, ink)
  p.oval(0, top, 21, 18, wine)
  p.oval(0, top, 21, 16, red)
  p.oval(0, top, 19, 18, ink)
  p.oval(0, top, 18, 17, gold)
  p.oval(0, top, 17, 16, maroon)
  for (let i = 0; i < 20; i++) {
    const a = (Math.PI * 2 * i) / 20
    p.rect(Math.round(Math.cos(a) * 16), top + Math.round(Math.sin(a) * 15), 1, 1, light)
  }
  p.oval(0, top, 15, 14, navy)
  p.oval(0, top, 14, 13, plum)
  p.oval(0, top, 13, 12, night)
  at(p, 0, top, () => {
    if (k < 4) boots(p, k % 4 === 3 ? white : gold)
    else paw(p, k % 4 === 3 ? white : mint)
  })
  for (const f of [false, true])
    at(
      p,
      0,
      0,
      () => {
        const lit = f ? k < 4 : k >= 4
        const dx = lit ? 2 + Math.abs((k % 4) - 1) : 0
        tile(p, bronze, ink, [22, 14], [15 + dx, 1], [19 + dx, -2], [25, 14])
        p.line(20 + dx, 3, 24, 12, butter)
        disc(p, 16 + dx, -1, 5, ink, lit ? scarlet : pool, lit ? red : bay)
        p.oval(15 + dx, -2, 2, 1, lit ? peach : sky)
      },
      f,
    )
}

function stool(p: Pixel, lit: boolean) {
  p.oval(0, 22, 21, 3, ink)
  for (const x of [-15, 11]) {
    box(p, x, 12, 5, 11, ink, bronze)
    p.line(x + 2, 12, x + 2, 20, peach)
    p.line(x + 1, 21, x + 3, 21, gold)
  }
  box(p, -18, 8, 37, 9, ink, wine)
  p.rect(-17, 11, 35, 3, bronze)
  tile(p, scarlet, ink, [-21, 11], [-16, 3], [-12, 1], [14, 1], [19, 5], [21, 10], [18, 13], [-19, 13])
  facet(p, red, [-19, 9], [-15, 3], [13, 2], [18, 7], [14, 9])
  p.line(-18, 11, 18, 11, gold)
  p.line(-17, 5, -12, 2, apricot)
  p.line(-12, 2, 12, 2, peach)
  for (const x of [-15, 0, 15]) disc(p, x, 10, 2, maroon, gold, butter)
  if (lit) {
    p.oval(0, 5, 9, 3, butter)
    p.star(0, 5, 3, light)
  }
}

export function steps() {
  const row = (n: number) => [0, 1, 2, 3].map((i) => n + i)
  return sheet(
    {
      w: 56,
      h: 56,
      count: 26,
      columns: 7,
      paint(p, i) {
        if (i < 16) at(p, 28, 39, () => print(p, i >= 8, i % 8 >= 4, i % 4))
        else if (i < 24) at(p, 28, 28, () => drum(p, i - 16))
        else at(p, 28, 28, () => stool(p, i === 25))
      },
    },
    {
      idle: [row(0), 7],
      boot: [row(4), 9],
      paw: [row(8), 7],
      step: [row(12), 9],
      drum: [[...row(16), ...row(20)], 5],
      seat: [[24], 1],
      guest: [[25], 1],
    },
  )
}
