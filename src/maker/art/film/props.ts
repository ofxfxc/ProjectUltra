/** @file 星星电影院的引路牌、工作灯和胶片盒。所有像素在本地绘制，亮灭由物件状态决定。 */
import {
  type Pixel,
  sheet,
  cycle,
  ink,
  navy,
  port,
  wine,
  tomato,
  tango,
  denim,
  ice,
  pool,
  aqua,
  butter,
  blush,
  gold,
  brown,
  chalk,
  disc,
  wheel,
} from './light.ts'

/** @brief 双面搪瓷牌在左侧出口由绑定表水平翻转。锁住时箭头收起，颜色之外还改变了形状。 */
export function portal() {
  return sheet(
    {
      w: 42,
      h: 42,
      count: 5,
      paint(p, k) {
        const lit = k !== 0
        p.oval(21, 39, 12, 2, ink)
        p.rect(13, 36, 17, 3, ink)
        p.rect(14, 37, 15, 1, denim)
        p.rect(18, 14, 6, 22, ink)
        p.rect(19, 18, 1, 18, ice)
        p.rect(20, 25, 2, 10, denim)
        p.rect(17, 32, 8, 2, ink)
        p.rect(18, 32, 6, 1, gold)
        for (const [i, c] of [ink, lit ? ice : blush, lit ? pool : wine, ink].entries()) {
          p.rect(4 + i, 3 + i, 34 - 2 * i, 20 - 2 * i, c)
          p.rect(2 + i, 5 + i, 38 - 2 * i, 16 - 2 * i, c)
        }
        if (lit) {
          for (let i = 0; i < 3; i++) {
            const x = 10 + i * 7
            const c = (k - 1) % 3 === i ? chalk : i === 2 ? aqua : pool
            for (let j = -5; j <= 5; j++) p.rect(x + 5 - Math.abs(j), 13 + j, 4, 1, c)
          }
          for (let i = 0; i < 6; i++) p.rect(8 + i * 5, 3, 2, 1, (i + k) % 3 ? pool : chalk)
        } else {
          p.rect(17, 7, 8, 7, tomato)
          p.rect(19, 9, 4, 4, ink)
          p.rect(15, 12, 12, 7, tango)
          p.rect(15, 12, 12, 1, blush)
          p.rect(20, 14, 2, 3, ink)
          p.rect(9, 14, 4, 1, wine)
          p.rect(29, 14, 4, 1, wine)
        }
      },
    },
    { idle: [[0], 1], off: [[0], 1], on: [[1, 2, 3, 4], 6], turnOn: [[0, 4, 0, 1, 2, 3], 12, false] },
  )
}

function sparkle(p: Pixel, x: number, y: number, n: number) {
  const r = [1, 2, 4, 3, 2, 1, 0, 0][n]
  if (!r) return
  p.rect(x - r, y, 2 * r + 1, 1, butter)
  p.rect(x, y - r, 1, 2 * r + 1, chalk)
  if (r > 2) p.rect(x - 1, y - 1, 3, 3, chalk)
}

/** @brief 剧院散场后留一盏工作灯。存档后从橘色跳到青色，并多出一道十字光。 */
export function lamp() {
  return sheet(
    {
      w: 40,
      h: 40,
      count: 16,
      columns: 4,
      paint(p, n) {
        const lit = n >= 8,
          u = n % 8,
          c = lit ? aqua : gold,
          b = lit ? pool : brown
        p.oval(20, 37, 10, 2, ink)
        p.rect(14, 34, 13, 4, ink)
        p.rect(15, 34, 11, 1, c)
        p.rect(16, 35, 9, 2, b)
        p.rect(18, 14, 5, 20, ink)
        p.rect(19, 20, 1, 14, b)
        p.rect(20, 16, 1, 17, c)
        p.rect(16, 21, 9, 3, ink)
        p.rect(17, 21, 7, 1, c)
        p.rect(16, 16, 9, 3, ink)
        p.rect(17, 17, 7, 1, b)
        disc(p, 20, 11, 7, ink, b, c, lit ? ice : butter, chalk)
        p.rect(17, 13, 7, 1, c)
        p.rect(19, 10, 1, 5, b)
        p.rect(21, 10, 1, 5, b)
        p.rect(19, 9, 3, 1, b)
        sparkle(p, 13, 9, u)
        sparkle(p, 28, 6, (u + 4) % 8)
        if (lit) sparkle(p, 25, 17, (u + 2) % 8)
      },
    },
    {
      idle: [cycle, 6],
      off: [cycle, 6],
      on: [cycle.map((v) => v + 8), 8],
      turnOn: [[5, 13, 0, 10, 8], 13, false],
    },
  )
}

export function tin() {
  return sheet(
    {
      w: 34,
      h: 28,
      count: 9,
      columns: 3,
      paint(p, n) {
        p.oval(17, 25, 14, 2, ink)
        p.oval(17, 21, 13, 5, ink)
        p.oval(17, 20, 12, 5, denim)
        p.oval(17, 18, 13, 5, ink)
        p.oval(17, 18, 12, 4, ice)
        p.oval(17, 18, 10, 3, navy)
        if (n === 8) {
          p.rect(17, 20, 4, 4, port)
          p.rect(18, 20, 2, 4, wine)
          return
        }
        wheel(p, 16, 13, 10, 0, true)
        sparkle(p, 23, 8, n)
      },
    },
    { idle: [cycle, 6], off: [cycle, 6], on: [[8], 1], turnOn: [[5, 2, 8], 12, false] },
  )
}

/** @brief 同一组小道具分动作复用。倒下的座位留下两枚螺钉，盖住原本的碰撞脚印。 */
export function remnants() {
  return sheet(
    {
      w: 54,
      h: 36,
      count: 5,
      paint(p, n) {
        if (n === 0) {
          p.oval(27, 32, 23, 3, port)
          for (const x of [11, 42]) {
            p.oval(x, 32, 6, 2, ink)
            p.rect(x - 2, 26, 5, 6, navy)
            p.oval(x, 27, 4, 2, ice)
            p.line(x - 2, 27, x + 2, 26, denim)
          }
        } else if (n === 1) {
          p.oval(27, 31, 20, 4, ink)
          p.oval(27, 29, 19, 4, ice)
          p.oval(27, 29, 18, 3, navy)
          p.line(24, 26, 29, 28, ink)
          p.line(29, 29, 24, 32, ink)
        } else {
          p.oval(27, 33, 17, 2, ink)
          p.rect(22, 25, 10, 8, ink)
          p.rect(24, 25, 2, 8, brown)
          p.rect(12, 2, 30, 27, ink)
          p.rect(13, 3, 28, 25, brown)
          p.rect(14, 4, 26, 23, n === 3 ? gold : butter)
          for (let i = 0; i < 4; i++) p.rect(16, 15 + i * 3, [20, 17, 22, 11][i], 1, brown)
          p.rect(16, 6, 22, 7, n === 2 ? tango : navy)
          if (n === 4) p.rect(17, 7, 20, 3, ice)
          else for (let i = 0; i < 3; i++) p.rect(19 + i * 6, 7, 3, n === 2 ? 5 : 4, chalk)
        }
      },
    },
    { idle: [[0], 1], crack: [[1], 1], notice: [[2], 1], desk: [[3], 1], page: [[4], 1] },
  )
}
