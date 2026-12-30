/** @file 短脚鼓手。鼓槌先于钳尖起落，敲击鼓面的那一拍换成收紧的剪影。 */
import {
  type Pixel,
  at,
  tile,
  facet,
  disc,
  swing,
  ink,
  wine,
  maroon,
  scarlet,
  red,
  apricot,
  peach,
  gold,
  butter,
  light,
  white,
  blue,
  azure,
  navy,
  pool,
  jade,
  mint,
  sky,
  ice,
  pink,
} from './ink.ts'
import { type Joint, stroke } from './tailor.ts'
import { type Beat, vendor } from './entrance.ts'

function foot(p: Pixel, i: number, t: Beat) {
  const x = 12 + i * 5
  const y = 27 - (i === 2 ? 3 : 0) - t.rise
  const k = (i + t.k) % 8
  const h = 13 + i + swing[k]
  const u = 12 + i * 5
  const l = u + 5 - i
  tile(
    p,
    maroon,
    ink,
    [9, 12],
    [u, h - 3],
    [l, h - 1],
    [x + 5, y - 2],
    [x + 2, y],
    [x + 1, h + 3],
    [8, h + 3],
  )
  facet(p, red, [12, h], [u, h - 2], [l - 1, h - 1], [x + 4, y - 3], [x + 1, h + 2])
  p.line(u, h - 2, l - 1, h - 1, peach)
  p.line(x + 3, y - 4, x + 3, y - 2, gold)
}

function barrel(p: Pixel) {
  tile(p, wine, ink, [-16, -2], [-16, 7], [-13, 11], [-5, 13], [5, 13], [13, 11], [16, 7], [16, -2])
  p.oval(0, 7, 15, 5, maroon)
  p.rect(-14, 1, 29, 7, scarlet)
  p.rect(-11, 1, 17, 9, red)
  p.rect(-15, 4, 2, 4, gold)
  p.rect(13, 2, 2, 6, gold)
  for (const a of [-10, -4, 2, 8]) {
    p.line(a, 4, a + 3, 10, butter)
    p.line(a + 3, 10, a + 6, 4, peach)
  }
  p.oval(0, 2, 17, 5, ink)
  p.oval(0, 1, 16, 5, gold)
  p.oval(0, 0, 17, 5, ink)
  p.oval(0, 0, 16, 4, peach)
  p.oval(0, 0, 14, 3, butter)
  p.oval(-1, 0, 13, 2, light)
  p.oval(-1, 0, 6, 1, scarlet)
  for (const x of [-11, -6, 0, 6, 11]) p.rect(x, Math.abs(x) > 7 ? 4 : 5, 1, 1, white)
  disc(p, 0, 9, 4, ink, blue, jade)
  p.star(0, 9, 2, light)
}

function claws(p: Pixel, t: Beat, near: boolean) {
  const isHit = t.bite && (near ? t.k === 4 : t.k === 5)
  const phase = (t.k + Number(near ? 0 : 6)) % 8
  const reach = t.cast
    ? [1, 0, -3, -4, 6, 5, 4, 2][phase]
    : t.smile
      ? -4
      : t.down || t.rest
        ? 7
        : swing[phase]
  const [x, y]: Joint = [isHit ? 23 : t.recoil ? 27 : 26, 2 + reach]
  const wrist: Joint = [x, y]
  const elbow: Joint = [19, 11 + swing[phase]]
  for (const [r, c] of [
    [4, ink],
    [3, maroon],
    [2, red],
  ] as const) {
    stroke(p, [13, 7], elbow, r, c)
    stroke(p, elbow, wrist, r, c)
  }
  const tip: Joint = isHit
    ? [7, 13]
    : t.rest || t.down
      ? [9, 8]
      : t.cast && phase < 4
        ? [32, -26]
        : t.smile
          ? [23, -26]
          : [20, -18 + swing[phase]]
  stroke(p, [x + 2, y + 2], tip, 2, ink)
  stroke(p, [x + 2, y + 2], tip, 1, gold)
  p.line(x, y, ...tip, butter)
  disc(p, ...tip, 4, ink, scarlet, red)
  p.rect(tip[0] - 1, tip[1] - 2, 2, 2, light)
  at(p, x, y, () => {
    tile(
      p,
      maroon,
      ink,
      [-8, 0],
      [-8, -4],
      [-5, -9],
      [0, -10],
      [2, -9],
      [-2, -5],
      [-1, -2],
      [3, -2],
      [6, -6],
      [5, -10],
      [8, -8],
      [10, -4],
      [9, 2],
      [5, 6],
      [-2, 7],
      [-6, 4],
    )
    facet(
      p,
      scarlet,
      [-7, 0],
      [-7, -4],
      [-4, -8],
      [0, -9],
      [-3, -5],
      [-2, -1],
      [4, -1],
      [7, -5],
      [7, -7],
      [9, -3],
      [7, 1],
      [4, 3],
      [-4, 4],
    )
    p.oval(-3, 1, 3, 2, red)
    p.line(-6, -4, -4, -7, peach)
    p.line(1, 1, 5, 0, apricot)
    p.rect(-5, 0, 3, 1, butter)
    disc(p, 2, 3, 1, red)
  })
  if (isHit) {
    p.star(8, 12, 5, white)
    p.line(5, 9, 2, 6, peach)
    p.line(10, 9, 12, 6, gold)
    p.line(11, 13, 16, 13, light)
  }
}

function shell(p: Pixel, t: Beat) {
  p.oval(0, 3, 20, 14, ink)
  p.oval(0, 3, 19, 13, maroon)
  p.oval(-1, 1, 18, 11, red)
  p.oval(-3, 3, 15, 8, apricot)
  p.oval(-3, 4, 13, 7, peach)
  tile(p, blue, ink, [10, -10], [19, -17], [27, -15], [19, -11], [25, -9], [18, -6], [12, -7])
  p.line(14, -10, 22, -15, sky)
  tile(
    p,
    azure,
    ink,
    [-18, -8],
    [-12, -14],
    [1, -16],
    [13, -13],
    [19, -8],
    [19, -2],
    [10, -6],
    [-2, -8],
    [-11, -7],
    [-17, -3],
  )
  p.line(-13, -10, -3, -13, light)
  p.line(-3, -13, 11, -11, light)
  p.line(11, -11, 17, -7, light)
  disc(p, 16, -9, 4, ink, blue, azure, sky)
  disc(p, -2, -12, 4, ink, white, red)
  for (const x of [-10, 6]) {
    const y = -16 - (t.recoil ? 1 : t.smile ? 2 : 0) + (t.down ? 4 : 0)
    stroke(p, [x, -6], [x, y], 3, ink)
    stroke(p, [x, -6], [x, y], 2, red)
    disc(p, x, y, 6, ink, peach, white)
    if (t.wink) {
      const d = t.smile ? -2 : 2
      p.line(x - 3, y, x, y + d, ink)
      p.line(x, y + d, x + 3, y, ink)
      if (t.recoil) {
        p.line(x - 2, y + 2, x + 2, y - 2, ink)
        p.line(x - 2, y - 2, x + 2, y + 2, ink)
      }
    } else {
      p.oval(x - 1, y + 1, 2, 3, ink)
      p.rect(x - 2, y - 1, 2, 2, white)
      if (t.down) disc(p, x - 3, y + 4 + swing[t.k], 2, blue, sky, ice)
    }
    const h = t.down ? 1 : -1
    const q = x < 0 ? 1 : -1
    stroke(p, [x - q * 5, y - 4 + h * 2], [x + q * 3, y - 4 - h], 1, wine)
    p.line(x - q * 5, y - 5 + h * 2, x + q * 3, y - 5 - h, red)
  }
  p.oval(-12, 2, 3, 1, pink)
  p.oval(8, 2, 3, 1, pink)
  if (t.speak || t.smile) {
    p.oval(-2, 2, 6, 4, ink)
    p.oval(-2, 4, 4, 2, scarlet)
    p.rect(-6, 0, 7, 2, light)
  } else if (t.rest || t.down || t.recoil) p.line(-6, 3, 1, 2, ink)
  else {
    tile(p, light, ink, [-9, 0], [-3, 2], [5, 0], [3, 4], [-3, 5], [-7, 4])
    p.line(-4, 3, -4, 4, apricot)
  }
  tile(p, pool, ink, [-18, 6], [-9, 9], [1, 10], [10, 9], [17, 5], [14, 15], [-12, 15])
  p.line(-15, 7, -9, 11, mint)
  p.line(14, 7, 9, 11, jade)
}

export function drummer() {
  return vendor((p, t) => {
    p.oval(0, 28, 29, 4, ink)
    p.oval(1, 28, 19, 2, navy)
    at(p, t.lean, t.rise + 1, () => {
      for (const flip of [false, true])
        at(
          p,
          0,
          0,
          () => {
            for (let i = 2; i >= 0; i--) foot(p, i, t)
          },
          flip,
        )
      shell(p, t)
      at(p, -3, 15, () => barrel(p))
      at(p, 0, 0, () => claws(p, t, false), true)
      claws(p, t, true)
      if (t.recoil) p.star(-18, -6, 5, light)
      if (t.smile) p.star(12, -23, 3, white)
    })
  })
}
