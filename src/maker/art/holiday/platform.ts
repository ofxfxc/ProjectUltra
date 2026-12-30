/** @file 假日线的乘车口。开门时灯箱、半扇检票门和指示灯一起移动。 */
import {
  type Pixel,
  sheet,
  disc,
  box,
  tile,
  ink,
  navy,
  dark,
  slate,
  wet,
  pearl,
  forest,
  ocean,
  lake,
  teal,
  mint,
  plum,
  bark,
  brick,
  coral,
  peach,
  amber,
  gold,
  lamp,
} from './ink.ts'
import { number } from './lift.ts'

function column(p: Pixel, x: number) {
  box(p, x, 28, 10, 62, ink, navy)
  for (let y = 31; y < 84; y += 9) {
    box(p, x, y, 10, 10, ink, slate)
    p.line(x + 1, y + 8, x + 8, y + 1, navy)
    p.rect(x + 2, y + 1, 1, 7, wet)
    p.rect(x + 6, y + 3, 2, 2, dark)
  }
  box(p, x - 2, 76, 14, 14, ink, dark)
  p.rect(x, 78, 10, 2, wet)
  for (let y = 82; y < 89; y += 2) p.rect(x, y, 10, 1, ink)
}
function gate(p: Pixel, dx: number, s: number) {
  const x = s < 0 ? 30 - dx : 52 + dx
  box(p, x, 63, 22, 23, ink, brick)
  p.rect(x + 1, 64, 19, 4, coral)
  p.rect(x + 2, 64, 19, 1, peach)
  p.rect(x + 2, 83, 18, 2, bark)
  for (let u = 0; u < 3; u++)
    for (let y = 0; y < 7; y++) p.rect(x + 3 + 5 * u + (y >> 1), 70 + y, 2, 1, gold)
  p.rect(x + 1, 68, 20, 1, bark)
}
function fence(p: Pixel, x: number, open: boolean, lit: boolean) {
  box(p, x - 1, 60, 13, 28, ink, plum)
  p.rect(x, 63, 2, 23, wet)
  p.rect(x + 3, 65, 6, 15, navy)
  for (let i = 0; i < 3; i++) p.rect(x + 3, 68 + i * 4, 6, 2, dark)
  const c = open ? teal : coral
  box(p, x - 2, 59, 15, 7, ink, dark)
  p.rect(x, 61, 11, 2, lit ? c : wet)
  disc(p, x + 5, 55, 5, ink, navy, c, c, lit ? lamp : ink)
  p.rect(x + 3, 53, 2, 1, lamp)
  box(p, x - 3, 82, 17, 7, ink, dark)
  p.rect(x - 2, 83, 14, 1, pearl)
}

export const platform = () =>
  sheet(
    {
      w: 104,
      h: 98,
      count: 7,
      columns: 4,
      paint(p, i) {
        const lit = i !== 0 && i !== 6
        const open = i >= 2
        // 轨道往城里拐，透过站牌仍能看到远楼。
        for (const x of [43, 58]) {
          tile(p, pearl, ink, [x - 1, 86], [x + 14, 51], [x + 15, 51], [x + 2, 86])
          p.line(x + 14, 50, x + 21, 42, ink)
        }
        for (const v of [0, 3, 8, 15, 24]) {
          const x = 56 - ~~(v / 2.4)
          p.rect(x, 52 + v, 20, 2, dark)
          p.rect(x, 52 + v, 20, 1, slate)
        }
        box(p, 7, 87, 90, 7, ink, slate)
        p.rect(12, 88, 80, 1, pearl)
        box(p, 30, 90, 44, 7, ink, dark)
        for (let x = 34; x < 70; x += 4) p.rect(x, 93, 2, 2, open ? mint : peach)
        for (const x of [16, 78]) column(p, x)
        for (const side of [-1, 1]) gate(p, [0, 0, 3, 8, 14, 18, 18][i], side)
        for (const x of [20, 73]) fence(p, x, open, lit)
        for (const x of [12, 76]) {
          box(p, x, 10, 16, 17, ink, navy)
          p.rect(x + 2, 14, 11, 8, slate)
          disc(p, x + 8, 10, 7, ink, navy, wet, ink, slate, ink, gold)
          p.rect(x - 5, 9, 26, 2, ink)
        }
        tile(p, forest, ink, [4, 25], [16, 14], [88, 14], [100, 25])
        p.rect(17, 15, 70, 2, pearl)
        p.rect(14, 19, 76, 3, lake)
        box(p, 2, 22, 100, 9, ink, navy)
        p.rect(3, 23, 98, 1, teal)
        p.rect(6, 26, 92, 1, lake)
        p.rect(12, 29, 81, 1, peach)
        for (const x of [12, 34, 70, 92]) {
          disc(p, x, 26, 2, ink, peach, lit ? lamp : amber)
          p.rect(x - 2, 31, 6, 2, navy)
        }
        box(p, 25, 31, 54, 5, ink, slate)
        p.rect(32, 34, 40, 1, gold)
        disc(p, 52, 23, 17, ink, plum, bark, peach, plum, navy)
        number(p, 1, 45, 18, mint)
        number(p, 3, 53, 18, mint)
        // 站名牌下的小月牙
        disc(p, 52, 41, 3, ink, amber, gold)
        disc(p, 51, 40, 1, ink)
        for (const x of [18, 80]) {
          box(p, x - 3, 34, 12, 17, ink, ocean)
          p.rect(x - 2, 35, 10, 1, teal)
          box(p, x, 38, 6, 10, navy, lit ? lamp : peach)
          p.rect(x, 44, 6, 3, amber)
        }
      },
    },
    { idle: [[0, 0, 0, 1, 1, 1], 5], off: [[0, 0, 0, 1, 1, 1], 5], on: [[2, 3, 4, 5, 6, 5], 10, false] },
  )
