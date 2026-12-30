/** @file 水母厨师。伞瓣、触手、蒸笼和团子签的摆幅各不相同。 */
import {
  type Pixel,
  at,
  disc,
  box,
  tile,
  facet,
  swing,
  ink,
  plum,
  wine,
  maroon,
  scarlet,
  red,
  peach,
  bronze,
  gold,
  butter,
  light,
  white,
  sky,
  ice,
  pool,
  bay,
  jade,
  mint,
  lilac,
  pink,
  rose,
} from './ink.ts'
import { type Joint, stroke } from './tailor.ts'
import { type Beat, vendor } from './entrance.ts'

function cap(p: Pixel, t: Beat) {
  p.oval(0, -8, 21, 14, ink)
  p.oval(0, -8, 20, 13, wine)
  p.oval(-1, -9, 19, 12, scarlet)
  p.oval(-2, -11, 17, 10, red)
  p.oval(-4, -13, 14, 8, pink)
  p.oval(-5, -13, 12, 8, rose)
  p.oval(-10, -13, 6, 4, peach)
  p.oval(-10, -14, 4, 2, white)
  p.rect(-16, -11, 3, 2, light)
  p.oval(13, -13, 3, 2, rose)
  p.rect(9, -10, 2, 2, light)
  jelly(p, t)
  for (let i = 0; i < 5; i++) {
    const x = i * 9 - 18
    const y = [-4, -6, -7, -6, -4][i] + Number(t.rise >= 3)
    p.oval(x, y, 5, 5, ink)
    p.oval(x, y - 1, 5, 5, maroon)
    p.oval(x, y - 2, 5, 5, i === 4 ? scarlet : red)
    p.oval(x, y - 4, 4, 4, i === 4 ? red : pink)
    p.oval(x - 1, y - 5, 2, 2, rose)
    p.line(x - 2, y, x, y + 2, peach)
    p.line(x, y + 2, x + 2, y, peach)
    disc(p, x, y + 3, 2, wine, gold, light)
  }
  // 蒸汽一样的小厨师帽。
  at(p, 3 + swing[t.k], -20, () => {
    for (const [r, col] of [
      [5, ink],
      [4, sky],
    ] as const) {
      disc(p, -5, -4, r, col)
      disc(p, 5, -4, r, col)
      disc(p, 0, -6, r, col)
    }
    for (const x of [-5, 0, 5]) disc(p, x, x === 0 ? -7 : -5, 3, white)
    box(p, -7, -3, 15, 6, ink, sky)
    p.rect(-6, -4, 10, 5, white)
    p.line(-4, -3, -4, 0, ice)
    p.line(2, -3, 2, 0, sky)
    p.line(-6, 1, 5, 1, butter)
  })
}

function jelly(p: Pixel, t: Beat) {
  p.oval(0, 3, 18, 13, plum)
  p.oval(-1, 3, 17, 12, pink)
  p.oval(-2, 3, 15, 11, rose)
  p.oval(-3, 4, 14, 9, light)
  p.oval(-3, 2, 14, 9, white)
  for (const x of [-9, 3]) {
    if (t.recoil) {
      p.line(x - 2, 2, x + 2, 6, ink)
      p.line(x - 2, 6, x + 2, 2, ink)
    } else if (t.wink) {
      p.line(x - 2, 5, x, 5 + (t.smile ? -2 : 1), ink)
      p.line(x, 5 + (t.smile ? -2 : 1), x + 2, 5, ink)
    } else {
      p.oval(x, 4, 2, 3, ink)
      p.rect(x - 2, 2, 5, 4, ink)
      p.rect(x - 1, 2, 2, 2, white)
      p.rect(x, 6, 1, 1, pool)
      if (t.down) p.line(x - 2, 2, x + 1, 1, ink)
    }
  }
  for (const x of [-14, 7]) {
    p.oval(x, 7, 2, 1, rose)
    p.rect(x - 1, 7, 1, 1, red)
  }
  if (t.speak) {
    p.oval(-3, 8, 3, 2, ink)
    p.oval(-3, 9, 2, 1, pink)
  } else if (t.down || t.rest || t.recoil) p.line(-5, 9, -2, 9, plum)
  else {
    p.line(-5, 7, -4, 8, ink)
    p.line(-4, 8, -2, 8, ink)
    p.line(-2, 8, 0, 6, ink)
  }
  if (t.down) disc(p, 6, 9 + swing[t.k], 2, bay, sky, white)
}

function tentacle(p: Pixel, a: Joint, b: Joint, c: Joint, dark = false) {
  for (const [r, color] of [
    [3, ink],
    [2, dark ? wine : pink],
    [1, dark ? lilac : rose],
  ] as const) {
    stroke(p, a, b, r, color)
    stroke(p, b, c, r, color)
  }
  p.oval(...c, 1, 1, dark ? pink : light)
}

function skewer(p: Pixel, t: Beat) {
  const lift = t.cast
    ? [-1, -4, -7, -10, 0, 1, 0, -1][t.k]
    : t.recoil
      ? -4
      : t.smile
        ? -3
        : t.down || t.rest
          ? 4
          : 0
  const end: Joint = [-23 + (t.bite ? 1 : 0), 9 + lift]
  const top: Joint = t.bite ? [-38, lift + 5] : [-30 - (t.down ? 5 : 0), lift - 12]
  tentacle(p, [-12, 9], [-19, 15], end)
  stroke(p, end, top, 1, ink)
  p.line(...end, ...top, gold)
  if (t.bite) {
    p.star(-33, lift + 4, 3, butter)
    p.line(-35, lift, -30, lift + 1, peach)
    p.line(-37, lift + 9, -31, lift + 8, light)
  } else {
    for (let i = 0; i < 3; i++) {
      const f = 0.22 + 0.3 * i
      const x = Math.round(end[0] + (top[0] - end[0]) * f),
        y = Math.round(end[1] + (top[1] - end[1]) * f)
      disc(p, x, y, 4, ink, [bay, bronze, wine][i])
      p.oval(x, y - 1, 3, 2, [mint, butter, rose][i])
      p.rect(x - 2, y - 2, 2, 1, white)
    }
  }
}

function steamer(p: Pixel, t: Beat) {
  const y = (t.rest || t.down ? 15 : t.bite ? 4 : 10) + swing[t.k]
  tentacle(p, [12, 7], [23, y + 6], [27, y])
  at(p, 24, y, () => {
    tile(p, bronze, ink, [-10, -4], [10, -4], [8, 6], [-7, 6])
    facet(p, gold, [-8, -3], [4, -3], [3, 5], [-6, 5])
    p.line(-7, 2, 8, 2, maroon)
    p.line(-5, 0, -5, 4, butter)
    p.oval(0, -4, 11, 3, ink)
    p.oval(0, -4, 10, 2, gold)
    p.oval(0, -4, 8, 1, wine)
    for (const x of [-5, 0, 5]) {
      const h = x === 0 ? -7 : -5
      disc(p, x, h, 3, bronze, light, white)
      p.line(x, h - 2, x + 1, h - 1, peach)
    }
    for (let i = 0; i < 2; i++) {
      const a = (t.k + 4 * i) % 8
      const x = i * 6 - 4 + swing[a]
      p.line(x, -10 - a, x + 1, -12 - a, a < 5 ? ice : sky)
    }
  })
}

export function cook() {
  return vendor((p, t) => {
    p.oval(0, 31, 20, 3, ink)
    p.oval(0, 31, 13, 1, plum)
    at(p, t.lean, t.rise, () => {
      for (let i = 0; i < 5; i++) {
        const x = 6 * i - 12,
          j = (i + t.k) % 8
        tentacle(p, [x, 8], [x + swing[j], 19], [x + swing[(j + 2) % 8] * 2, 23 + swing[j]], i % 2 !== 0)
      }
      tile(p, bay, ink, [-15, 8], [14, 8], [8, 20], [2, 22], [-7, 20])
      tile(p, jade, pool, [-10, 11], [9, 11], [1, 20])
      p.line(-7, 14, 0, 19, mint)
      disc(p, -1, 16, 3, wine, gold, light)
      steamer(p, t)
      cap(p, t)
      skewer(p, t)
      if (t.smile) p.star(-21, -16, 2 + swing[t.k], butter)
      if (t.recoil) p.star(-19, -6, 4, light)
    })
  })
}
