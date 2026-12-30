/** @file 三更的外湾。月光、远岸和水底单独成片，水面另有逐帧的高光。 */
import {
  type Pixel,
  sheet,
  random,
  disc,
  ink,
  navy,
  light,
  white,
  butter,
  peach,
  rose,
  mist,
  sky,
  iris,
  gold,
  lilac,
  pink,
} from './ink.ts'

export const moonX = 224
const twilight = [
  '#110f32',
  '#191344',
  '#221a58',
  '#292365',
  '#322c77',
  '#423689',
  '#594097',
  '#78499c',
  '#9e589c',
  '#c96899',
  '#ee8594',
  '#ffa583',
  '#ffce87',
]
const line = [0, 7, 14, 21, 28, 34, 42, 49, 57, 64, 69, 74, 79, 89]
const midnight = [
  '#080921',
  '#090b28',
  '#0b0e31',
  '#101239',
  '#11133f',
  '#141646',
  '#191b50',
  '#22205d',
  '#302867',
  '#41357b',
  '#53408c',
  '#685099',
  '#8361a2',
]
function canopy(p: Pixel, colours: string[], late: boolean) {
  for (let n = 0; n < colours.length; n++) {
    const y = line[n],
      end = line[n + 1]
    p.rect(0, y, 384, end - y, colours[n])
    if (n > 1 && n < 11)
      for (let i = n % 4; i < 384; i += 4) {
        p.rect(i, y - 1, 1, 1, colours[n])
        p.rect((i + 2) % 384, y, 1, 1, colours[n - 1])
      }
  }
  const rnd = random(937)
  for (let i = 0; i < (late ? 119 : 253); i++) {
    const x = 3 + Math.floor(rnd() * 378),
      y = 3 + Math.floor(rnd() * 57)
    const color =
      rnd() < (late ? 0.72 : 0.45) ? colours[5 + Math.floor(y / 11)] : [lilac, mist, sky, rose][i % 4]
    if (i % 16 === 1) p.star(x, y, i % 3 ? 1 : 2, color)
    else p.rect(x, y, 1, 1, color)
  }
}

function moon(p: Pixel, x: number, y: number, colours: string[]) {
  for (const [i, c] of [
    '#674098',
    '#9553a1',
    '#c769a0',
    '#ed819d',
    '#ffa995',
    '#ffd994',
    peach,
    butter,
  ].entries()) {
    const r = [37, 33, 30, 28, 26, 24, 23, 22][i]
    if (i < 4) {
      for (let j = -r; j <= r; j++) {
        const w = Math.floor(Math.sqrt((r + 0.4) ** 2 - j * j))
        const band = line.findIndex((hi) => y + j < hi) - 1
        const halo = colours[Math.min(12, band + i + 1)]
        const edge = Math.min(w, Math.round(Math.sqrt(Math.max(0, (r - 2) ** 2 - j * j))))
        p.rect(x - edge, y + j, edge * 2 + 1, 1, halo)
        for (let u = -w; u <= w; u++)
          if (Math.abs(u) > edge && ((u + j) & 1) === 0) p.rect(x + u, y + j, 1, 1, halo)
      }
    } else disc(p, x, y, r, c)
  }
  disc(p, x - 1, y - 1, 21, light)
  p.oval(x - 4, y - 4, 17, 17, '#ffffdb')
  for (const [a, b, r] of [
    [11, -5, 3],
    [9, 2, 1],
    [-8, 13, 4],
    [-12, 8, 2],
    [5, 15, 2],
  ])
    p.oval(x + a, y + b, r, r, light)
  p.rect(x - 38, y + 12, 19, 1, peach)
  p.rect(x + 18, y - 10, 12, 1, rose)
  p.star(x - 28, y - 20, 2, butter)
  p.star(x + 28, y - 12, 1, white)
}

function bank(p: Pixel, late: boolean) {
  const rnd = random(5328)
  for (let i = 0; i <= 1; i++) {
    const color = late ? (i ? '#241e53' : '#312965') : i ? '#413579' : '#794990'
    for (let x = 0; x < 384; x++) {
      const ridge =
        Math.sin(x / 18 + i * 4) * 0.14 + Math.cos(x / 7 - i) * 0.12 + Math.sin(x / 39) * 0.29
      const h = 88 - Math.round(79 + i * 5 - (0.66 + ridge) * Math.abs(x - 216) * 0.12 - rnd() * 2)
      p.rect(x, 88 - h, 1, h + 2, color)
    }
  }
  p.rect(0, 85, 384, 10, '#483a7e')
  for (let x = 0; x < 383; ) {
    const h = 2 + Math.floor(rnd() * 7),
      w = Math.min(384 - x, 2 + Math.floor(rnd() * 9))
    p.rect(x, 90 - h, w, h + 2, '#272665')
    for (let u = 0; u < w; u += 2)
      if (rnd() < 0.35) p.rect(u + x, 91 - h, 1, 1, rnd() < 0.3 ? rose : peach)
    x += w
  }
  p.rect(0, 91, 384, 3, iris)
  for (let i = 0; i < 125; i++)
    p.rect(Math.floor(rnd() * 382), 90 + (i % 4), (i % 2) + 1, 1, i % 3 ? pink : gold)
}
function sunset(p: Pixel, frame: number) {
  const late = frame === 1,
    colours = late ? midnight : twilight
  canopy(p, colours, late)
  moon(p, moonX, late ? 38 : 41, colours)
  bank(p, late)
  const tones = ['#565397', '#354d90', '#224383', '#173578', '#192963', '#131c45', navy, ink]
  let y = 94
  for (const [i, color] of tones.entries()) {
    const h = i === 7 ? 216 - y : [4, 5, 7, 9, 14, 21, 24][i]
    p.rect(0, y, 384, h, color)
    y += h
  }
  const rnd = random(277)
  for (let j = 0; j < 66; j++) {
    const w = Math.round(7 + j * 0.42 + rnd() * 23),
      x = moonX - 2 - Math.floor(w / 2) + Math.round(rnd() * 10 - 4)
    if (j % 4 !== 2)
      p.rect(x, 94 + j, w, 1, ['#bb739d', '#986699', '#594887', '#443d7b'][Math.floor(j / 17)])
  }
  for (let j = 0; j < 300; j++) {
    const y = 95 + Math.floor(rnd() * 119)
    p.rect(
      Math.floor(rnd() * 368),
      y,
      1 + Math.floor(rnd() * 13),
      1,
      tones[Math.min(7, Math.floor(Math.sqrt(y - 94) * 0.9))],
    )
  }
}
export function evening() {
  return sheet({ w: 384, h: 216, count: 2, paint: sunset }, { idle: [[0], 1], night: [[1], 1] })
}
