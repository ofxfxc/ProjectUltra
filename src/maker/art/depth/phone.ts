/** @file 值班蟹。背上的拨盘是壳，一只钳子负责拨号，另一只收听海浪。 */
import {
  at,
  tile,
  orb,
  ink,
  blue,
  rim,
  gulf,
  milk,
  gold,
  peach,
  red,
  rust,
  rose,
  wine,
  copper,
  sheet,
  type Pixel,
} from './paint.ts'

function handset(p: Pixel) {
  tile(
    p,
    gulf,
    ink,
    [-19, 1],
    [-13, -4],
    [-7, -5],
    [7, -5],
    [14, -4],
    [19, 1],
    [18, 4],
    [11, 4],
    [8, 0],
    [-7, 0],
    [-11, 4],
    [-18, 4],
  )
  p.rect(-9, -4, 19, 1, rim)
  p.rect(-4, -4, 6, 1, milk)
  for (const flip of [false, true])
    at(p, 0, 0, flip, () => {
      p.rect(11, 0, 8, 7, ink)
      p.rect(10, 4, 11, 5, ink)
      p.rect(11, 5, 9, 2, peach)
      p.rect(12, 1, 6, 3, blue)
      p.rect(12, 1, 5, 1, rim)
    })
}
function claw(p: Pixel, x: number, y: number, grip: number) {
  at(p, x, y, false, () => {
    p.line(-5, 5, 1, 0, ink)
    p.line(-5, 4, 1, -1, red)
    tile(
      p,
      red,
      ink,
      [-5, -3],
      [-3, -6 - grip],
      [0, -8 - grip],
      [-1, -3],
      [1, -2],
      [4, -5],
      [5, -1],
      [4, 2],
      [1, 4],
      [-3, 3],
    )
    p.line(-4, -2, -2, -4, rose)
    p.rect(-3, -4, 1, 2, milk)
    p.rect(0, 2, 3, 1, wine)
  })
}

function crab(p: Pixel, i: number) {
  const rest = i >= 5 && i < 10,
    talk = i >= 10
  const n = i % 5
  const bounce = rest ? 0 : n === 1 || n === 3 ? 1 : 2
  at(p, 32, 50 - bounce, false, () => {
    // 四对踩住话线的小脚。
    for (const flip of [false, true])
      at(p, 0, 0, flip, () => {
        for (const j of [0, 1, 2]) {
          const x = 8 + j * 5,
            dy = (j + n) % 3 === 1 ? 1 : 0
          tile(
            p,
            red,
            ink,
            [x - 5, 1],
            [x + 2, 2],
            [x + 5, 6 + dy],
            [x + 6, 10 + bounce - dy],
            [x + 3, 9 + bounce - dy],
            [x, 5],
            [x - 5, 6],
          )
          p.rect(x + 1, 3, 2, 1, rose)
        }
      })
    tile(p, wine, ink, [-18, 2], [-15, -17], [-8, -23], [8, -23], [15, -17], [18, 2], [16, 6], [-15, 6])
    p.oval(0, -7, 15, 12, red)
    p.rect(-14, -4, 29, 6, red)
    p.rect(-15, 2, 31, 2, rust)
    p.rect(-12, 3, 25, 1, copper)
    // 拨盘。
    orb(p, 0, -6, 10, ink, peach, milk)
    for (let j = 0; j < 9; j++) {
      const a = j * 0.61 + 0.85 + (talk ? n * 0.12 : 0)
      orb(p, Math.round(6 * Math.cos(a)), Math.round(6 * Math.sin(a)) - 6, 1, ink)
    }
    orb(p, 0, -6, 4, rust, peach, milk, gold)
    p.oval(0, -5, talk && n === 2 ? 2 : 1, talk ? n % 3 : 0, rust)
    for (const flip of [false, true])
      at(p, 0, 0, flip, () => {
        const y = -16 + (flip && talk ? 1 : 0)
        p.rect(10, y, 4, 7, ink)
        p.rect(11, y, 2, 7, rose)
        orb(p, 12, y - 2, 5, ink, wine, red)
        p.oval(12, y - 2, 3, 3, ink)
        if (n === 4 || (rest && n === 0)) p.rect(10, y - 2, 5, 1, gold)
        else p.oval(12, y - 2, 1, 2, milk)
        p.rect(13, -12, 3, 1, peach)
        const lift = -2 - (flip ? n : 4 - n) + (talk ? -4 : 0)
        for (let j = -2; j <= 2; j++)
          p.line(17, j, 21, lift + j + 2, j === 0 ? rose : Math.abs(j) === 1 ? red : ink)
        claw(p, 24, lift, n === 2 ? 2 : 0)
      })
    const height = -30 - (talk ? 6 : 0) - (rest ? 0 : (n % 2) * 2)
    const shake = rest ? 0 : n % 2 ? 1 : -1
    for (let j = 0; j < 6; j++) {
      const x = 18 + (j % 2 ? 2 : 0)
      p.rect(x - 1, height + 6 + j * 3, 4, 4, ink)
      p.rect(x, height + 7 + j * 3, 2, 1, rim)
    }
    at(p, shake, height, false, () => handset(p))
    if (!rest && n !== 0)
      for (const flip of [true, false])
        at(p, 0, 0, flip, () => {
          p.line(22, height - 2, 27, height - 6, gold)
          p.line(24, height + 1, 29, height, milk)
          if (n === 2) p.star(25, height - 8, 2, peach)
        })
  })
}
/** @brief 关灯前的招呼、接线和打盹沿用同一张图。 */
export function phone() {
  const ring = [0, 1, 2, 3, 1, 3, 1, 2, 3, 1, 0, 0, 0, 0, 4, 0],
    talk = [10, 11, 12, 13, 14, 13, 12, 11]
  return sheet(
    { w: 64, h: 64, count: 15, paint: crab },
    {
      idle: [ring, 9],
      off: [ring, 9],
      on: [[5, 5, 5, 6, 7, 8, 9, 5], 4],
      talk: [talk, 11],
      speak: [talk, 11],
      lift: [talk, 8, false, { 1: 'click', 5: 'beep' }],
      turnOn: [[10, 12, 13, 14, 8], 12, false],
    },
  )
}
