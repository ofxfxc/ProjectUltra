/** @file 傍晚的楼群。远楼、河岸和坡上的高架轨道各用单独一张透明底片。 */
import {
  type Pixel,
  random,
  single,
  sheet,
  at,
  wrap,
  tile,
  box,
  amber,
  peach,
  coral,
  lamp,
  ink,
  navy,
  slate,
  dark,
  gold,
} from './ink.ts'

function district(p: Pixel, kind: number, night: number) {
  const r = random(9005 + kind * 100)
  const [face, edge, shine] = (
    night
      ? [
          ['#3566a1', '#3e7db2', '#7dc6d2'],
          ['#304788', '#3360a2', '#68bdd8'],
          ['#252e62', '#2e4184', '#60a5ca'],
        ]
      : [
          ['#a85171', '#cc6975', '#f8967b'],
          ['#7d4169', '#a55171', '#ea806e'],
          ['#583560', '#853f67', '#f97868'],
        ]
  )[kind]
  for (let x = -3; x < 384; ) {
    const w = 5 + kind * 2 + ~~(r() * 9)
    const y =
      79 + kind * 11 + ~~(r() * 16) - Math.round((Math.cos(x * 0.045 - kind) + 1) * (r() * 12 + 1))
    const roof = w > 7 && r() > 0.4
    const start = y + (roof ? 3 : 0)
    wrap(p, x, start, w, 216 - start, face)
    if (roof) wrap(p, x + 2, y, w - 4, 4, face)
    wrap(p, x, start, w, 1, shine)
    const rising = x < 234
    const side = rising ? x + w - 3 : x
    wrap(p, side, start + 1, 3, 215 - start, edge)
    if (r() > 0.55) {
      const h = 3 + ~~(r() * 9)
      wrap(p, x + 3, y - h, 1, h, face)
      wrap(p, x + 3, y - h, 1, 1, lamp)
    }
    for (let v = start + 3; v < 145; v += kind === 2 ? 4 : 3) {
      if (r() > 0.94) {
        wrap(p, x, v, w, 1, edge)
        continue
      }
      for (let u = x + 1; u < x + w - 1; u += 3)
        if (r() < 0.57) wrap(p, u, v, kind === 2 ? 2 : 1, 1, r() < 0.19 ? gold : shine)
    }
    x += w + ~~(r() * 3)
  }
}
function needle(p: Pixel, x: number, y: number, a: string, b: string, c: string) {
  at(p, x, y, () => {
    p.rect(-1, -12, 3, 15, a)
    p.rect(0, -19, 1, 19, a)
    p.rect(-3, -5, 7, 6, a)
    p.star(0, -19, 1, coral)
    p.rect(0, -19, 1, 1, lamp)
    p.rect(0, -11, 1, 6, c)
    p.rect(-6, 0, 13, 139, a)
    for (const k of [-5, -3, -1, 1, 3, 5]) p.rect(k, 1, 1, 126, b)
    for (let i = 2; i < 96; i += 3) p.rect(-4, i, 9, 1, i % 9 === 2 ? c : a)
    for (const k of [-9, 6]) {
      p.rect(k, 9, 4, 114, a)
      p.rect(k + 1, 10, 1, 110, b)
    }
    p.rect(-6, 0, 13, 1, c)
    p.rect(-4, -3, 9, 1, b)
  })
}
export const skyline = () =>
  sheet(
    {
      w: 384,
      h: 216,
      count: 2,
      paint(p, night) {
        district(p, 0, night)
        needle(p, 175, 71, night ? '#315694' : '#964b71', night ? '#3774a6' : '#d05e75', '#ffaa74')
        district(p, 1, night)
        needle(p, 84, 64, night ? '#272f67' : '#653a68', night ? '#4273aa' : '#964778', '#ffc77d')
        needle(p, 335, 57, night ? '#253066' : '#593565', night ? '#3c6f99' : '#aa5377', '#ffbd80')
        district(p, 2, night)
        for (let x = 0; x < 384; x++) {
          const n = Math.sin((x * Math.PI) / 192)
          const y = ~~(131 + 18 * n)
          p.rect(x, y, 1, 216 - y, night ? '#242656' : '#49315b')
          if (x % 6 < 3) p.rect(x, y + 1, 1, 4, night ? '#384880' : '#784567')
        }
      },
    },
    { idle: [[0], 1], night: [[1], 1] },
  )

function tower(p: Pixel, x: number, y: number, w: number, r: () => number) {
  const h = 216 - y
  const brick = '#332754'
  p.rect(x, y, w, h, brick)
  p.rect(x + 1, y + 1, w - 4, h - 1, '#29224c')
  p.rect(x + w - 4, y, 4, h, '#553667')
  p.rect(x + w - 1, y, 1, h, '#925078')
  for (let j = y + 3; j < 215; j += 5) {
    if (r() < 0.15) {
      p.rect(x, j, w, 1, '#61416f')
      continue
    }
    for (let u = x + 2; u < x + w - 5; u += 4) {
      const t = r()
      p.rect(u, j, 2, 2, t < 0.03 ? lamp : t < 0.16 ? peach : t < 0.4 ? '#d95b63' : slate)
      if (t < 0.2) p.rect(u, j + 1, 2, 1, '#e46561')
    }
  }
  p.rect(x, y, w, 1, '#b96170')
  p.rect(x + 3, y - 3, w - 7, 3, brick)
  if (w > 14) {
    p.rect(x + 5, y - 9, 2, 9, brick)
    p.rect(x + 4, y - 9, 5, 1, coral)
    box(p, x + w - 9, y - 5, 6, 5, navy, slate)
  }
}
function cistern(p: Pixel, x: number, y: number, r: number) {
  for (const sign of [-1, 1]) {
    p.line(x + sign * r, y, x - sign * r, y + 24, navy)
    p.rect(x + sign * r, y, 2, 29, navy)
  }
  p.rect(x - r - 2, y + 8, r * 2 + 6, 2, navy)
  p.rect(x - r - 2, y - 12, r * 2 + 6, 14, navy)
  for (let k = -r; k <= r; k += 3) p.rect(x + k, y - 10, 1, 10, slate)
  p.rect(x + r + 1, y - 11, 1, 12, coral)
  tile(p, dark, navy, [x - r - 4, y - 12], [x + 1, y - 18], [x + r + 5, y - 12])
  p.line(x + 1, y - 18, x + r + 5, y - 12, peach)
  p.rect(x - r - 2, y - 2, r * 2 + 6, 1, '#aa5f7d')
  p.rect(x - 1, y - 21, 3, 4, ink)
  p.rect(x + 1, y - 21, 1, 1, amber)
}
export const blocks = () =>
  single(384, 216, (p) => {
    const r = random(785)
    for (let x = 0; x < 375; ) {
      const w = Math.min(384 - x, 12 + ~~(r() * 16))
      const y = 128 + ~~(r() * 38) + Math.round(Math.sin(x * 0.04) * 19)
      tower(p, x, y, w, r)
      x += w + ~~(r() * 5)
    }
    for (const [x, y, w] of [
      [6, 98, 25],
      [38, 127, 22],
      [121, 122, 19],
      [188, 129, 30],
      [279, 111, 24],
      [345, 91, 31],
    ]) {
      tower(p, x, y, w, r)
      if (x === 6 || x === 345) cistern(p, x + 11, y - 15, 8)
    }
    for (let x = 0; x < 384; x++) {
      const y = 104 + Math.round(Math.sin((x * Math.PI) / 96) * 5)
      p.rect(x, y, 1, 4, '#3e2850')
      p.rect(x, y, 1, 1, '#dc686c')
      if (x % 9 === 2) p.rect(x, y - 2, 1, 1, amber)
      if (x % 48 === 15) p.rect(x, y + 4, 3, 211 - y, dark)
    }
    // 下部逐层堆叠屋檐，给轨道下面留出几盏常亮的窗。
    p.rect(0, 187, 384, 29, navy)
    for (let i = 0; i < 18; i++) {
      const x = i * 21,
        y = 155 + ~~(r() * 42)
      p.rect(x, y, 23, 216 - y, ink)
      p.rect(x, y, 23, 3, dark)
      p.rect(x + 1, y, 21, 1, '#714364')
      for (let k = 3; k < 20; k += 4) p.rect(x + k, y + 7, 2, 3, r() < 0.35 ? peach : slate)
    }
  })
