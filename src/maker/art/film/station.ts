/** @file 七秒的站台。旅客在胶片内循环招手，玻璃中的摄影者是独立可叠加的一层。 */
import {
  type Pixel,
  sheet,
  random,
  disc,
  local,
  tile,
  facet,
  ink,
  navy,
  coal,
  denim,
  fog,
  ice,
  chalk,
  gold,
  butter,
  brown,
  blush,
  plum,
  port,
  wine,
  tango,
  tomato,
} from './light.ts'

function platform(p: Pixel) {
  for (const [y, c] of [
    [0, denim],
    [23, '#605176'],
    [42, '#ac636e'],
    [55, '#d6745b'],
    [64, blush],
    [76, gold],
  ] as const)
    p.rect(0, y, 256, 144 - y, c)
  disc(p, 69, 66, 30, '#e18966', '#ffa064', '#ffbb69')
  disc(p, 69, 66, 24, butter, butter, chalk)
  const rand = random(741)
  for (let i = 0; i < 41; i++) {
    const y = 31 + ~~(rand() * 44)
    const w = ~~(rand() * 28) + 3
    const x = ~~(rand() * 208)
    p.rect(x, y, w, 1, i % 2 ? blush : butter)
    p.rect(x + 3, y - 1, Math.max(1, w - 9), 1, y < 50 ? '#a26571' : gold)
  }
  for (let i = 0; i < 143; i += 8) {
    const h = 3 + ~~(rand() * 16)
    p.rect(i, 89 - h, 9, h, port)
    p.rect(i, 89 - h, 1, h, brown)
    if (i % 3 === 1) p.rect(i + 4, 83 - h, 1, 7, port)
  }
  p.rect(0, 85, 162, 9, plum)
  p.rect(0, 94, 256, 8, navy)
  for (let y = 88; y < 103; y += 5) {
    p.rect(0, y, 138, 3, coal)
    p.rect(0, y, 138, 1, brown)
  }
  for (const x of [18, 107]) {
    p.rect(x, 29, 4, 68, plum)
    p.rect(x, 29, 1, 68, brown)
    for (let j = 0; j < 3; j++) {
      const y = 32 + j * 6
      p.rect(x - 5, y, 14, 2, plum)
      p.rect(x - 4, y - 1, 2, 1, brown)
      p.rect(x + 6, y - 1, 2, 1, brown)
    }
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < (x > 100 ? 48 : 89); i++)
        p.rect(x + i, 32 + 6 * k + Math.sin((i * Math.PI) / 89) * 10, 1, 1, plum)
  }
  p.rect(0, 102, 256, 42, coal)
  p.rect(0, 102, 256, 4, brown)
  p.rect(0, 103, 256, 1, gold)
  for (let i = 0; i < 25; i++) p.rect(i * 10, 106, 7, 2, port)
  facet(p, port, [56, 109], [100, 109], [156, 143], [24, 143])
  for (let i = 0; i < 22; i++) p.line(i * 10, 110, i * 12, 143, ink)
  for (const y of [112, 119, 129, 142]) p.rect(0, y, 256, 1, ink)
}

function train(p: Pixel) {
  p.rect(143, 33, 113, 71, ink)
  p.rect(145, 35, 111, 67, port)
  p.rect(148, 37, 108, 63, brown)
  p.rect(151, 40, 105, 50, '#d67f51')
  for (let j = 0; j < 4; j++) {
    const x = 154 + 26 * j
    p.rect(x, 43, 21, 31, coal)
    p.rect(x + 1, 44, 19, 27, plum)
    p.rect(x + 1, 44, 19, 5, brown)
    p.rect(x + 1, 48, 19, 1, gold)
    p.rect(x + 1, 50, 19, 2, blush)
    p.rect(x + 1, 52, 19, 2, port)
    p.line(x + 2, 61, x + 10, 53, brown)
    p.line(x + 2, 65, x + 13, 54, '#9c5050')
    p.rect(x, 72, 21, 2, butter)
    if (j !== 1) p.rect(x - 3, 37, 1, 63, port)
  }
  p.rect(145, 77, 111, 3, wine)
  p.rect(145, 81, 111, 1, gold)
  p.rect(147, 90, 109, 8, port)
  p.rect(147, 94, 109, 3, plum)
  p.rect(146, 32, 110, 3, navy)
  p.rect(153, 35, 103, 1, butter)
  p.rect(147, 44, 2, 17, blush)
}
function canopy(p: Pixel) {
  p.rect(0, 0, 256, 14, ink)
  p.rect(0, 14, 256, 5, coal)
  p.rect(0, 19, 256, 1, port)
  for (let x = 4; x < 245; x += 28) {
    p.rect(x, 5, 23, 7, coal)
    p.line(x, 14, x + 11, 5, navy)
    p.line(x + 11, 5, x + 22, 14, navy)
  }
  for (const x of [8, 185, 241]) {
    p.rect(x, 16, 7, 107, ink)
    p.rect(x + 1, 19, 1, 104, denim)
    p.rect(x + 2, 17, 1, 95, plum)
    p.rect(x + 5, 23, 1, 96, coal)
    p.rect(x - 4, 118, 15, 7, ink)
    p.rect(x - 4, 117, 15, 1, dustColor)
    p.rect(x - 2, 62, 11, 10, ink)
    if (x !== 241) for (let i = 0; i < 4; i++) p.line(x + 6, 37 + i, x + 28, 15 + i, ink)
    if (x > 8) for (let i = 0; i < 4; i++) p.line(x, 37 + i, x - 22, 15 + i, ink)
  }
  p.rect(33, 19, 2, 6, ink)
  p.rect(29, 24, 10, 2, ink)
  p.rect(30, 26, 8, 4, gold)
  p.rect(31, 26, 6, 3, butter)
  p.rect(119, 16, 3, 10, ink)
  disc(p, 120, 36, 13, ink, port, brown, butter)
  for (let k = 0; k < 12; k++)
    p.rect(120 + Math.cos((k * Math.PI) / 6) * 9, 36 + Math.sin((k * Math.PI) / 6) * 9, 1, 1, port)
  p.line(120, 36, 119, 28, ink)
  p.line(120, 36, 115, 32, ink)
}
const dustColor = '#704654'
function wave(p: Pixel, n: number) {
  const tilt = [0, 1, 2, 1, 0, -1, -2, -1][n]
  local(p, 126, 111, false, () => {
    p.oval(4, 0, 23, 2, ink)
    for (const x of [-4, 4]) {
      p.rect(x - 2, -18, 5, 17, ink)
      p.rect(x, -14, 2, 10, navy)
      p.rect(x - 4, -2, 8, 3, ink)
    }
    tile(p, ink, ink, [-7, -37], [7, -35], [14, -10], [-11, -12], [-7, -24])
    facet(p, navy, [-5, -33], [4, -33], [6, -24], [10, -14], [-7, -14])
    facet(p, denim, [-6, -32], [-1, -30], [-3, -23], [-6, -18])
    p.line(-7, -31, -9, -15, butter)
    for (let i = 0; i < 3; i++) p.rect(0, -25 + 4 * i, 1, 1, gold)
    p.rect(7, -21, 9, 11, ink)
    p.rect(8, -20, 6, 9, port)
    p.rect(8, -20, 6, 1, gold)
    tile(p, navy, ink, [5, -33], [10, -30], [13, -20], [7, -21])
    const u = -18 - tilt * 2,
      v = -41 + Math.abs(tilt)
    tile(p, denim, ink, [-5, -32], [-12, -27], [u + 2, v + 4], [u - 3, v + 5], [-14, -21], [-5, -25])
    p.line(-14, -23, u - 2, v + 5, butter)
    p.oval(u, v + 2, 3, 3, ink)
    p.oval(u, v + 2, 2, 2, blush)
    for (let j = 0; j < 3; j++) p.rect(u - 2 + 2 * j, v - 2 + Math.abs(1 - j), 1, 4, butter)
    local(p, tilt > 0 ? 1 : 0, -41, false, () => {
      p.oval(5, -4, 7, 7, ink)
      p.oval(6, -5, 6, 5, port)
      disc(p, 0, 0, 9, ink, coal, navy)
      p.oval(-1, 1, 6, 6, blush)
      p.oval(-3, 2, 4, 5, butter)
      facet(p, coal, [-7, -4], [5, -7], [7, 3], [0, -2], [-6, 0])
      p.line(-7, -5, -3, -8, blush)
      for (const x of [-4, 1]) p.rect(x, 1, 1, n === 4 ? 1 : 2, ink)
      p.rect(-3, 5, 3, 1, brown)
      p.rect(-7, 7, 15, 4, port)
      p.rect(-7, 8, 13, 2, tango)
      tile(
        p,
        wine,
        ink,
        [5, 9],
        [16, 6 + tilt],
        [22, 8 + tilt],
        [19, 12 + tilt],
        [9, 10 + tilt],
        [5, 12],
      )
      p.line(5, 9, 18, 8 + tilt, tomato)
    })
  })
}
/** @brief 站台和玻璃中的人分别导出，构图与出现时机由分镜决定。 */
export function departure() {
  return sheet(
    {
      w: 256,
      h: 144,
      count: 8,
      columns: 4,
      paint(p, n) {
        platform(p)
        train(p)
        canopy(p)
        wave(p, n)
        const rand = random(321)
        for (let i = 0; i < 36; i++)
          p.rect(5 + ~~(rand() * 242), 8 + ((~~(rand() * 126) + 16 * n) % 128), 1, 1, i % 2 ? ice : fog)
        p.rect(0, 136, 256, 8, ink)
      },
    },
    { idle: [[0, 1, 2, 3, 4, 5, 6, 7], 7], still: [[0], 1] },
  )
}
export function reflection() {
  return sheet(
    {
      w: 32,
      h: 32,
      count: 4,
      paint(p, n) {
        local(p, 16, 26, false, () => {
          p.oval(0, -4, 9, 5, ink)
          p.rect(-9, -3, 19, 4, ink)
          disc(p, -1, -13, 6, port, ink)
          p.rect(-6, -20, 9, 4, ink)
          p.rect(-8, -17, 14, 2, coal)
          p.rect(-5, -19, 3, 1, brown)
          p.rect(-3, -14, 6, 3, brown)
          p.rect(-3, -13, 2, 1, butter)
          local(p, 0, n === 3 ? 3 : 0, false, () => {
            p.rect(-4, -12, 11, 7, coal)
            p.rect(-4, -12, 11, 1, fog)
            p.rect(-7, -10, 3, 4, port)
            disc(p, 2, -9, 4, ink, denim, coal)
            p.rect(1, -11, 1, 1, n === 2 ? chalk : ice)
            if (n === 2) p.star(3, -10, 2, butter)
          })
        })
      },
    },
    { idle: [[0, 0, 0, 1, 2, 3, 3, 3, 3], 4, false] },
  )
}
