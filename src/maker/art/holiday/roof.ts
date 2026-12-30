/** @file 空中走廊。画框内一格是 12×12 像素，和逻辑地图的 24×24 格一一对应。 */
import {
  type Pixel,
  sheet,
  at,
  disc,
  box,
  random,
  ink,
  plum,
  navy,
  dark,
  slate,
  wet,
  pearl,
  brick,
  coral,
  zest,
  peach,
  amber,
  lamp,
  forest,
  teal,
  mint,
} from './ink.ts'

function paving(p: Pixel, x: number, w: number, night: boolean) {
  const rand = random(829 + x)
  const pavement = night ? '#2a3056' : '#41345a'
  const rim = night ? '#434e75' : '#574064'
  const seam = night ? '#212343' : '#332342'
  const light = night ? '#57658b' : '#7d516b'
  const stain = night ? '#303859' : '#4c395e'
  p.rect(x, 0, w, 84, seam)
  for (let j = 0; j < 5; j++) {
    const y = j * 15 + 3
    for (let u = x; u < x + w; u += 24) {
      const len = Math.min(23, x + w - u - 1)
      p.rect(u, y, len, 14, rand() > 0.75 ? stain : pavement)
      p.rect(u, y, len, 1, rim)
      p.rect(u, y, 1, 12, rim)
      if (rand() > 0.5) p.rect(u, y + 13, len, 1, stain)
      if (rand() > 0.78) {
        const end = u + 2 + ~~(rand() * (len - 5))
        p.rect(end, y, 3, 1, light)
        p.line(end, y, end - 3, y + 3, seam)
        p.rect(end - 1, y, 1, 1, seam)
      }
      for (let i = 0; i < 6; i++)
        p.rect(
          u + 1 + ~~(rand() * (len - 3)),
          y + 1 + ~~(rand() * 12),
          (i % 2) + 1,
          1,
          i % 3 ? rim : stain,
        )
    }
  }
  // 沥青上残留一截淡亮的天光
  for (let j = 1; j < 33; j++) {
    const l = ~~(rand() * 13 + 3),
      cx = ~~(rand() * (w - l))
    p.rect(x + cx, j, l, 1, j < 8 && j % 2 === 1 ? light : rim)
  }
  for (const y of [7, 69]) {
    for (let d = x + 2; d < x + w - 4; d += 6) p.rect(d, y, 4, 1, light)
  }
}
function edge(p: Pixel, x: number, w: number) {
  box(p, x, 0, w, 5, ink, plum)
  p.rect(x + 1, 1, w - 2, 1, peach)
  p.rect(x + 1, 2, w - 2, 1, brick)
  for (const c of [x, x + w - 5]) {
    box(p, c, 0, 5, 83, ink, navy)
    p.rect(c + 1, 1, 1, 80, slate)
    for (let y = 6; y < 74; y += 12) p.rect(c + 2, y, 1, 2, coral)
  }
  box(p, x, 75, w, 9, ink, navy)
  p.rect(x + 1, 76, w - 2, 2, slate)
  p.rect(x + 1, 76, w - 2, 1, wet)
  p.rect(x + 1, 80, w - 2, 1, dark)
  for (let i = x + 4; i < x + w - 4; i += 12) {
    p.rect(i, 79, 7, 3, ink)
    p.rect(i + 1, 80, 5, 1, i % 24 === 4 ? dark : brick)
    p.rect(i, 76, 2, 1, pearl)
  }
  for (let i = x; i < x + w; i += 36) {
    box(p, i, 74, 6, 10, ink, slate)
    p.rect(i + 1, 75, 4, 2, wet)
    p.rect(i + 1, 79, 4, 4, navy)
    p.rect(i + 2, 80, 2, 1, brick)
  }
}
function stripes(p: Pixel, x: number, y: number, n: number, dir: number) {
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      const d = x + dir * (k + i * 7)
      p.rect(d, y + k, 3, 1, k === 0 ? peach : brick)
    }
  }
}
function catwalk(p: Pixel) {
  const a = 117
  p.rect(a, 35, 102, 26, ink)
  for (const y of [35, 57]) {
    p.rect(a, y + 1, 102, 1, coral)
    p.rect(a, y + 2, 102, 1, plum)
  }
  for (let x = a; x < 217; x += 6) {
    p.rect(x, 39, 5, 18, slate)
    p.rect(x, 39, 1, 18, wet)
    p.rect(x, 44, 5, 8, dark)
    p.rect(x, 40, 4, 1, ink)
    p.rect(x, 55, 4, 1, ink)
    p.rect(x, 41, 2, 1, teal)
    p.rect(x, 54, 2, 1, mint)
  }
}
export const roof = () =>
  sheet(
    {
      w: 336,
      h: 84,
      count: 4,
      columns: 2,
      paint(p, i) {
        if (i === 1 || i === 2) {
          for (const x of [0, 216]) {
            paving(p, x, 120, false)
            edge(p, x, 120)
            stripes(p, x + 26, 71, 10, 1)
          }
          if (i === 2) catwalk(p)
        } else {
          paving(p, 0, 336, i === 3)
          edge(p, 0, 336)
          for (const x of [13, 286]) {
            stripes(p, x, 71, 5, 1)
            for (const y of [17, 25, 63]) p.rect(x, y, 14, 1, slate)
          }
          // 旧日画出的电梯候梯线留出两个空脚印。
          if (!i)
            for (const x of [44, 91, 258]) {
              p.rect(x - 14, 12, 28, 1, brick)
              p.rect(x - 14, 13, 28, 1, zest)
            }
        }
      },
    },
    { idle: [[0], 1], split: [[1], 1], bridge: [[2], 1], night: [[3], 1] },
  )

/** @brief 护栏跟随所在的屋顶展开。楼梯缺口单独留空，不会在透视下连成浮桥。 */
export const rail = () =>
  sheet(
    {
      w: 336,
      h: 28,
      count: 2,
      paint(p, n) {
        for (const x of n ? [0, 216] : [0]) {
          const span = n ? 120 : 336
          for (let u = x + 3; u < x + span - 7; u += 24) {
            for (const i of [0, 10]) {
              p.line(u, 10 + i, u + 9, 16 + i, navy)
              p.line(u + 9, 16 + i, u + 15, 16 + i, navy)
              p.line(u + 15, 16 + i, Math.min(x + span - 3, u + 24), 10 + i, navy)
            }
          }
          for (const y of [8, 19]) {
            p.rect(x, y, span, 3, ink)
            p.rect(x + 1, y, span - 2, 1, y === 8 ? zest : brick)
            p.rect(x + 1, y + 1, span - 2, 1, y === 8 ? plum : dark)
          }
          for (let u = x; u <= x + span; u += 24) {
            const a = Math.min(x + span - 7, u + 2)
            box(p, a, 8, 5, 20, ink, dark)
            p.rect(a + 3, 9, 1, 16, brick)
            p.rect(a, 11, 5, 1, ink)
            p.rect(a, 23, 5, 1, ink)
            p.rect(a, 25, 5, 2, plum)
            if (u % 72 === 0 || u === x + span) {
              disc(p, a + 2, 5, 4, ink, coral, amber, lamp)
              p.rect(a + 2, 4, 1, 2, lamp)
              p.rect(a, 9, 5, 1, peach)
            } else {
              p.rect(a, 6, 5, 3, ink)
              p.rect(a + 1, 7, 3, 1, peach)
            }
          }
        }
      },
    },
    { idle: [[0], 1], split: [[1], 1] },
  )

/** @brief 脚踏板用两个不同颜色和图案标明站位，亮灯以后两个都变为金色。 */
export const plates = () =>
  sheet(
    {
      w: 32,
      h: 24,
      count: 4,
      paint(p, i) {
        const lit = i % 2 === 1
        const sun = i < 2
        const main = lit ? amber : sun ? coral : teal
        const shine = lit ? lamp : sun ? peach : mint
        const rim = lit ? brick : sun ? plum : forest
        const d = lit ? 1 : 0
        at(p, 16, 12 + d, () => {
          p.oval(0, 2, 15, 8, ink)
          p.oval(0, 0, 15, 8, rim)
          p.oval(0, -1, 15, 8, ink)
          p.oval(0, -1, 14, 7, main)
          p.oval(0, -1, 12, 6, rim)
          p.oval(0, -2, 12, 5, lit ? main : navy)
          for (const s of [-1, 1]) p.rect(s * 12, -2, 2, 1, shine)
          if (sun) {
            p.oval(0, -2, 4, 2, shine)
            p.rect(-1, -6, 3, 1, shine)
            p.rect(-1, 2, 3, 1, shine)
            for (const s of [-1, 1]) for (const y of [-5, 0]) p.rect(s * 6 - 1, y, 2, 2, shine)
          } else {
            p.oval(0, -2, 6, 3, shine)
            p.oval(2, -3, 5, 2, lit ? main : navy)
            p.star(4, -3, 1, shine)
          }
        })
      },
    },
    { idle: [[0], 1], solar: [[0], 1], lunar: [[2], 1], sunlit: [[1], 1], moonlit: [[3], 1] },
  )
