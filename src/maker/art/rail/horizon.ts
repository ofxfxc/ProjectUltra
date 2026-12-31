/** @file 拆成三张独立画片的天际线。光源不漂移，远处云、近处高架桥按不同速度掠过车窗。 */
import {
  type Pixel,
  at,
  disc,
  wrap,
  facet,
  random,
  sheet,
  tar,
  navy,
  blue,
  amber,
  cream,
  lilac,
  gold,
  petal,
  white,
  ice,
  mint,
  ink,
  steel,
  blush,
  glow,
} from './ink.ts'

const dusk = [
  '#282263',
  '#393080',
  '#523b91',
  '#774a9f',
  '#97549c',
  '#b95794',
  '#dd658c',
  '#f77e7b',
  '#ff9869',
  '#ffb85e',
  '#ffcf67',
  '#ffe78e',
]
const night = [
  '#080a25',
  '#0e1034',
  '#131744',
  '#181e54',
  '#232967',
  '#2e3676',
  '#34468a',
  '#3b5c96',
  '#42739e',
  '#5098b6',
  '#73c1cd',
  '#b1e4da',
]

/** @brief 日落和月出共享一个画幅。为倾斜镜头留出下半部的海与天光。 */
export function horizon(p: Pixel, late: boolean) {
  const palette = late ? night : dusk
  const randomize = random(1701)
  const x = late ? 108 : 291,
    y = late ? 41 : 55
  for (let i = 0; i < 12; i++) {
    const top = i * 7
    p.rect(0, top, 384, 7, palette[i])
    if (i > 0)
      for (let xx = i % 2; xx < 384; xx += 2) {
        p.rect(xx, top - (xx % 4 < 2 ? 1 : 2), 1, 1, palette[i])
        if (xx % 4 < 2) p.rect(xx, top + 1, 1, 1, palette[i - 1])
      }
  }
  p.rect(0, 84, 384, 132, late ? '#243361' : '#513069')
  for (let i = 0; i < 470; i++) {
    const yy = 86 + randomize() * 129
    wrap(
      p,
      xx(i, yy),
      yy,
      3 + randomize() * 19,
      1,
      late ? (yy < 111 ? '#3a5588' : '#20254e') : yy < 111 ? '#864072' : '#442962',
    )
  }
  function xx(i: number, y: number) {
    return i % 4 === 0 ? x + (randomize() - 0.5) * (y - 33) : randomize() * 384
  }
  for (let i = 0; i < 108; i++) {
    const xx = Math.round(2 + 380 * randomize()),
      yy = Math.round(2 + randomize() * (late ? 69 : 36))
    if (i % 12 === 2) p.star(xx, yy, 2, late ? ice : petal)
    else p.rect(xx, yy, 1, 1, late ? (i % 3 === 1 ? blue : ice) : i % 4 === 0 ? cream : lilac)
  }
  const corona = late
    ? ['#3d5392', '#6382b1', '#82bdd7', '#98f3ec']
    : ['#fa7484', '#fe876e', '#ffac5c', '#ffd15e']
  for (let i = 0; i < 4; i++) {
    const r = (late ? 24 : 32) - i * 3
    for (let j = -r; j <= r; j++) {
      const n = Math.floor(Math.sqrt(r * r - j * j))
      for (let k = -n; k <= n; k++) {
        if (!(i === 0 ? (k + j * 3) % 4 : (j + k) % 2) || (k * k + j * j < (r - 1.6) ** 2 && i > 0))
          p.rect(x + k, y + j, 1, 1, corona[i])
      }
    }
  }
  if (late) {
    disc(p, x, y, 13, mint, ice, white)
    p.oval(x - 4, y - 4, 10, 10, '#6595c1')
    p.oval(x - 6, y - 6, 10, 10, '#385087')
    p.star(x - 8, y - 6, 2, ice)
  } else {
    disc(p, x, y, 21, glow, cream, white, cream)
    p.oval(x, y - 3, 17, 15, white)
    p.rect(x - 26, y + 5, 58, 1, glow)
    p.rect(x - 40, y + 8, 68, 1, glow)
    p.rect(x - 18, y + 11, 67, 2, gold)
  }
  for (let i = 0; i < 92; i++) {
    const yy = Math.floor(randomize() * 127) + 85
    p.rect(x + (randomize() - 0.5) * (yy - 19) - 10, yy, 1 + randomize() * 10, 1, late ? mint : gold)
  }
}
export const skies = () =>
  sheet(
    { w: 384, h: 216, count: 2, paint: (p, i) => horizon(p, !!i) },
    { idle: [[0], 1], night: [[1], 1] },
  )

/** @brief 嵌在山脊后面的长云。左右相接，避开车窗循环时的断线。 */
export function clouds(p: Pixel, late: boolean) {
  const r = random(862)
  const colours = late
    ? ['#132455', '#2a3977', '#445991', '#6287ad']
    : ['#73417d', '#b34c86', '#fb8090', '#ffd695']
  for (let i = 0; i < 15; i++) {
    const x = Math.floor(r() * 384),
      y = 14 + Math.floor(54 * r())
    const j = y > 46 ? 1 : 0
    for (let k = 0; k < 8; k++) {
      const dx = x + Math.round(k * 6 * r()),
        w = 3 + Math.floor(r() * 21)
      const tall = Math.floor(2 + r() * 5)
      for (let h = 0; h < tall; h++)
        wrap(p, dx + h, y - h, w - h * 0.8 + 3, 1, colours[j + Number(h === 0)])
      if (!(k % 3)) wrap(p, dx - 7, y + 1, w, 1, colours[3])
    }
    wrap(p, x - 13, y - 1, 46, 1, colours[j])
    wrap(p, x - 3, y + 3, 12 + r() * 31, 1, colours[2])
  }
  // 飞燕的双翼只有两笔，运动来自这层的速度。
  for (const [x, y] of [
    [216, 29],
    [207, 32],
    [224, 33],
    [189, 31],
    [293, 22],
    [130, 42],
  ]) {
    p.line(x - 3, y - 1, x, y + 1, navy)
    p.line(x, y + 1, x + 3, y - 2, navy)
    p.rect(x - 1, y, 2, 1, navy)
  }
}
export const cirrus = () =>
  sheet(
    { w: 384, h: 80, count: 2, paint: (p, i) => clouds(p, !!i) },
    { idle: [[0], 1], night: [[1], 1] },
  )

function stacks(p: Pixel, late: boolean) {
  const r = random(45)
  const rim = late ? '#52759b' : '#f28582'
  const body = late ? '#213669' : '#6b3774'
  const side = late ? '#152957' : '#482d65'
  for (let i = 0; i < 39; i++) {
    const x = i * 10,
      y = late ? 72 + Math.floor(r() * 17) : 57 + Math.floor(r() * 18)
    p.rect(x, y, Math.min(10, 384 - x), 98 - y, body)
    p.rect(x, y, 3, 98 - y, side)
    p.rect(x + 2, y - 1, Math.min(6, 382 - x), 1, rim)
    if (r() > 0.48) p.rect(x + 1, y - 4, 1, 7, side)
    for (let k = y + 2; k < 84; k += 3) {
      for (let j = x + 2; j < Math.min(384, x + 10); j += 3) {
        if (r() > 0.54) p.rect(j, k, j === 383 ? 1 : 2, 1, r() > 0.55 ? rim : late ? ice : gold)
      }
    }
  }
  for (const [x, y] of [
    [9, 42],
    [30, 35],
    [42, 50],
    [150, 47],
    [207, 48],
    [320, 43],
    [358, 23],
    [367, 31],
  ]) {
    if (late && x < 180) continue
    p.rect(x, y, 6, 92 - y, side)
    p.rect(x + 4, y, 2, 92 - y, body)
    p.rect(x + 5, y, 1, 91 - y, rim)
    for (const dy of [0, 6, 14]) {
      p.rect(x - 1, y + dy, 8, 2, side)
      p.rect(x, y + dy, 6, 1, dy === 0 ? rim : body)
    }
    p.rect(x + 3, y - 3, 1, 3, side)
    p.rect(x + 3, y - 4, 1, 1, late ? mint : cream)
    p.line(x - 7, y + 28, x, y + 13, side)
  }
}
function viaduct(p: Pixel, late: boolean) {
  const r = random(650)
  for (let x = 0; x < 384; x += 48) {
    const y = 77
    p.rect(x, 84, 48, 17, late ? '#466c8e' : '#ac5583')
    p.rect(x, y, 48, 4, steel)
    p.rect(x, y, 48, 1, late ? blue : blush)
    p.rect(x, y + 4, 48, 2, navy)
    for (let i = 0; i <= 4; i++) p.rect(x + i * 9, y - 3, 1, 3, steel)
    p.rect(x, y - 3, 48, 1, steel)
    for (let i = 0; i < 48; i++) {
      const dx = i - 24
      const hole = Math.sqrt(Math.max(0, 20 ** 2 - dx ** 2))
      const high = 25 - Math.round(hole)
      p.rect(x + i, 83, 1, high, navy)
      if (high < 25) p.rect(x + i, 82 + high, 1, 1, late ? blue : '#9b4985')
    }
    for (let i = 0; i < 10; i++) if (r() > 0.4) p.rect(x + 1 + i * 4, y + 2, 2, 1, late ? ice : petal)
    if (x % 96 === 0) {
      p.rect(x + 11, y - 16, 1, 16, navy)
      p.rect(x + 9, y - 17, 5, 2, navy)
      p.rect(x + 10, y - 16, 3, 4, amber)
      p.rect(x + 11, y - 16, 1, 3, white)
    }
  }
}
export function town(p: Pixel, late: boolean) {
  stacks(p, late)
  for (const [x, y, h] of [
    [63, 40, 8],
    [243, 53, 5],
    [338, 48, 8],
  ]) {
    if (late && x < 300) continue
    at(p, x, y, () => {
      facet(p, steel, [-h, 0], [0, -h], [h, 0], [h, 49], [-h, 49])
      facet(p, navy, [-h, 0], [0, -h], [1, 46], [-h, 50])
      p.line(0, -h, h, 0, late ? blue : petal)
      p.rect(0, -h - 7, 1, 7, navy)
      p.star(0, -h - 7, 1, late ? ice : blush)
      for (let i = 2; i < 40; i += 5) {
        p.rect(-h, i - 1, h * 2, 1, navy)
        for (let j = -h + 2; j < h; j += 4) p.rect(j, i, 1, 3, late ? ice : gold)
      }
    })
  }
  viaduct(p, late)
  p.rect(0, 100, 384, 24, tar)
  for (let x = 0; x < 384; x += 16) {
    p.rect(x, 99, 16, 1, steel)
    p.rect(x + 1, 97, 1, 5, ink)
    p.line(x + 1, 97, x + 10, 87, navy)
    p.line(x + 7, 97, x + 14, 88, navy)
  }
  p.rect(0, 88, 384, 2, navy)
}
export const ironworks = () =>
  sheet({ w: 384, h: 124, count: 2, paint: (p, i) => town(p, !!i) }, { idle: [[0], 1], night: [[1], 1] })
