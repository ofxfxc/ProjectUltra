/** @file 年号梯的金属门框。百叶、珐琅楼层牌和轿厢各用独立画笔。 */
import {
  type Pixel,
  sheet,
  at,
  disc,
  box,
  tile,
  ink,
  navy,
  dark,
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

/** @brief 给电梯、门禁和打卡钟共用的窄身机械字。 */
export function number(p: Pixel, n: number, x: number, y: number, color: string) {
  const digit = [
    '111101101101111',
    '010110010010111',
    '111001111100111',
    '111001111001111',
    '101101111001001',
  ][n]
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 3; i++) if (digit[i + j * 3] === '1') p.rect(x + i * 2, y + j * 2, 2, 2, color)
}
function gauge(p: Pixel, open: boolean) {
  const color = open ? mint : lamp
  at(p, 60, 31, () => {
    // 电梯上的日晷与左右翼。
    for (const flip of [false, true])
      at(
        p,
        0,
        0,
        () => {
          for (let i = 0; i < 3; i++) {
            const x = 15 + i * 4,
              y = -6 + i * 5,
              w = 14 - i * 4
            tile(p, bark, ink, [-x - w, y], [-x, y], [-x, y + 4], [-x - w + 3, y + 4])
            p.rect(-x - w + 2, y + 1, w - 1, 1, gold)
            p.rect(-x - w + 3, y + 2, w - 2, 1, zest)
          }
        },
        flip,
      )
    disc(p, 0, 0, 17, ink, bark, amber, zest, plum)
    for (let n = 1; n <= 7; n++) {
      const a = (n * Math.PI) / 8
      const x = Math.round(12 * Math.cos(a)),
        y = Math.round(-12 * Math.sin(a))
      p.rect(x, y, 1, 2, amber)
    }
    tile(p, color, ink, [0, -15], [-5, -9], [5, -9])
    p.rect(-13, -8, 27, 17, ink)
    box(p, -12, -7, 25, 15, open ? lake : brick, open ? forest : plum)
    for (const s of [-10, 9]) p.rect(s, 0, 2, 1, open ? teal : peach)
    number(p, 1, -7, -5, color)
    number(p, open ? 3 : 2, 1, -5, color)
    p.rect(-7, 9, 15, 1, gold)
  })
}
function jamb(p: Pixel, flip: boolean) {
  at(
    p,
    60,
    0,
    () => {
      const x = -44
      box(p, x - 9, 40, 16, 58, ink, bark)
      box(p, x - 7, 42, 10, 50, plum, brick)
      for (let i = 0; i < 7; i++) {
        p.rect(x - 6, 49 + i * 6, 7, 1, bark)
        p.rect(x - 6, 50 + i * 6, 7, 1, coral)
      }
      p.rect(x - 9, 40, 1, 51, flip ? peach : ink)
      box(p, x - 8, 85, 11, 13, ink, plum)
      for (let i = 0; i < 3; i++) p.rect(x - 7, 87 + i * 3, 9, 1, bark)
      box(p, x, 41, 13, 57, ink, brick)
      p.rect(x + 1, 42, 1, 53, flip ? gold : zest)
      p.rect(x + 2, 43, 2, 49, zest)
      p.rect(x + 4, 43, 5, 49, coral)
      p.rect(x + 9, 43, 2, 49, bark)
      p.rect(x + 4, 52, 4, 28, brick)
      p.rect(x + 5, 53, 1, 25, bark)
      box(p, x - 1, 46, 15, 5, ink, bark)
      p.rect(x, 47, 10, 1, amber)
      p.rect(x + 1, 48, 11, 1, coral)
      for (let j = 0; j < 2; j++) {
        box(p, x - j, 83 + j * 8, 13 + j * 2, 8, ink, bark)
        p.rect(x - j + 1, 84 + j * 8, 8 + j * 3, 1, coral)
        for (let a = 0; a < 2; a++) p.rect(x + 2 + 7 * a, 86 + j * 8, 2, 2, zest)
      }
      // 两只玻璃灯罩
      p.rect(x + 1, 57, 11, 16, plum)
      box(p, x + 2, 56, 9, 16, ink, amber)
      p.rect(x + 3, 60, 7, 8, zest)
      p.rect(x + 4, 60, 5, 8, lamp)
      p.rect(x + 5, 61, 1, 6, white)
      p.rect(x + 3, 58, 7, 2, bark)
      p.rect(x + 3, 68, 7, 2, bark)
      p.rect(x + 4, 57, 3, 1, white)
    },
    flip,
  )
}
function casing(p: Pixel) {
  for (const side of [false, true])
    at(
      p,
      60,
      0,
      () => {
        p.rect(-35, 14, 4, 21, ink)
        p.rect(-34, 14, 2, 16, brick)
        p.rect(-34, 7, 1, 7, ink)
        disc(p, -34, 7, 2, plum, peach, lamp)
        box(p, -39, 35, 14, 25, ink, bark)
        for (const [i, h] of [21, 17, 13, 9].entries()) {
          const x = -33 + i * 6
          box(p, x, h, 8, 34, ink, brick)
          p.rect(x + 1, h + 1, 2, 10, zest)
          p.rect(x + 2, h + 1, 5, 1, gold)
        }
        p.rect(-24, 26, 19, 12, ink)
        for (let j = 0; j < 3; j++) p.rect(-22, 27 + j * 3, 17, 1, zest)
      },
      side,
    )
  disc(p, 60, 15, 12, ink, bark, brick, coral)
  p.rect(59, 4, 3, 12, bark)
  p.rect(60, 4, 1, 6, peach)
  disc(p, 60, 4, 3, ink, zest, gold, lamp)
  box(p, 15, 34, 91, 66, ink, plum)
  p.rect(21, 42, 79, 54, bark)
  p.rect(30, 43, 61, 53, ink)
  for (const flip of [false, true]) jamb(p, flip)
  box(p, 6, 34, 109, 10, ink, bark)
  p.rect(7, 35, 107, 4, brick)
  p.rect(8, 35, 105, 1, peach)
  p.rect(8, 39, 105, 1, plum)
  box(p, 4, 32, 113, 5, ink, coral)
  p.rect(6, 33, 109, 1, amber)
  p.rect(7, 34, 106, 1, zest)
  for (let i = 10; i <= 110; i += 5) p.rect(i, 41, 2, 1, zest)
  box(p, 12, 29, 97, 4, ink, bark)
  p.rect(15, 30, 91, 1, zest)
  for (const x of [13, 104]) {
    disc(p, x + 2, 30, 4, plum, coral, zest, peach)
    p.rect(x, 30, 4, 1, brick)
  }
  box(p, 14, 97, 93, 6, ink, plum)
  p.rect(16, 98, 89, 1, coral)
  p.rect(17, 99, 87, 1, bark)
  box(p, 24, 99, 73, 5, ink, bark)
  p.rect(25, 100, 71, 1, zest)
  p.rect(26, 101, 69, 1, plum)
}
function door(p: Pixel, n: number) {
  const gap = [0, 1, 4, 9, 16, 21, 24, 26][n]
  box(p, 32, 43, 57, 55, bark, ink)
  p.rect(34, 46, 53, 52, plum)
  for (const flip of [false, true])
    at(
      p,
      60,
      0,
      () => {
        p.rect(-26, 49, 12, 46, brick)
        p.rect(-18, 48, 6, 45, coral)
        p.rect(-15, 49, 2, 33, amber)
        p.rect(-19, 76, 10, 3, plum)
        p.rect(-19, 77, 10, 1, zest)
        p.rect(-10, 51, 2, 30, bark)
      },
      flip,
    )
  for (let y = 0; y < 10; y++) {
    const w = 12 + Math.floor(y * 1.45)
    p.rect(60 - w, 87 + y, w * 2 + 1, 1, y % 4 === 2 ? bark : brick)
  }
  p.rect(49, 52, 23, 3, gold)
  p.rect(48, 52, 25, 1, peach)
  p.rect(60, 73, 1, 7, gold)
  p.rect(58, 76, 5, 1, lamp)
  for (const flip of [false, true])
    at(
      p,
      60,
      0,
      () => {
        const x = -gap
        for (let u = -26; u <= x; u++) {
          const d = x - u
          const edge =
            d === 0
              ? ink
              : d === 1
                ? amber
                : d === 2
                  ? bark
                  : d === 23
                    ? ocean
                    : d === 24
                      ? teal
                      : d > 24
                        ? forest
                        : ocean
          p.rect(u, 48, 1, 49, edge)
          if (d <= 2) continue
          if (d < 23) {
            p.rect(u, 51, 1, 43, lake)
            p.rect(u, 52, 1, 40, ocean)
            p.rect(u, 53, 1, 12, forest)
            p.rect(u, 76, 1, 1, teal)
            p.rect(u, 77, 1, 1, lake)
            p.rect(u, 93, 1, 1, forest)
            if (d < 19 && d > 6) {
              p.rect(u, 53, 1, 19, ink)
              if (d < 18 && d > 7) {
                p.rect(u, 54, 1, 17, d % 4 === 0 ? ocean : navy)
                if (d % 4 > 0) {
                  p.rect(u, 54, 1, 5, amber)
                  p.rect(u, 59, 1, 1, zest)
                }
                p.rect(u, 53 + d, 1, 3, d % 4 === 0 ? lake : dark)
              }
            }
            if (d > 5 && d < 20) p.rect(u, 81, 1, 9, d % 3 === 0 ? lake : forest)
          }
        }
        p.rect(-27, 46, 26, 2, bark)
        p.rect(-28, 48, 2, 49, plum)
      },
      flip,
    )
  p.rect(34, 96, 53, 1, ink)
  for (let i = 36; i < 85; i += 4) p.rect(i, 97, 2, 1, n > 2 ? amber : zest)
}
export const lift = () =>
  sheet(
    {
      w: 120,
      h: 104,
      count: 8,
      columns: 4,
      paint(p, n) {
        casing(p)
        door(p, n)
        gauge(p, n > 0)
      },
    },
    {
      idle: [[0], 1],
      off: [[0], 1],
      turnOn: [[1, 2, 3, 4, 5, 6, 7], 18, false],
      on: [[7], 1],
      turnOff: [[6, 5, 4, 3, 2, 1, 0], 18, false],
    },
  )
