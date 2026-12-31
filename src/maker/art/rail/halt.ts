/** @file 暮燕号旧站房。铜绿雨檐、钟楼改成的灯塔和缺了一角的站号牌。 */
import {
  type Pixel,
  cycle,
  sheet,
  box,
  tile,
  at,
  disc,
  ink,
  navy,
  steel,
  indigo,
  mauve,
  wine,
  plum,
  brown,
  amber,
  gold,
  glow,
  cream,
  bay,
  pine,
  reef,
  mint,
  ice,
  sky,
  blue,
} from './ink.ts'

import { glass, shimmer } from './glass.ts'
import { sill } from './sill.ts'

function eaves(p: Pixel, lit: boolean) {
  for (const x of [-79, 79]) {
    box(p, x - 3, -69, 7, 23, ink, steel)
    box(p, x - 4, -70, 9, 4, ink, pine)
    p.rect(x - 2, -69, 5, 1, reef)
    p.line(x, -70, x, -77, ink)
    p.rect(x, -77, 1, 5, sky)
    p.star(x, -77, 1, lit ? gold : blue)
  }
  tile(p, bay, ink, [-94, -49], [-77, -65], [77, -65], [94, -49])
  p.rect(-77, -64, 155, 2, reef)
  p.rect(-80, -61, 161, 1, steel)
  for (const [y, n] of [
    [-60, 81],
    [-56, 84],
    [-52, 88],
  ]) {
    p.rect(-n, y, 2 * n + 1, 2, pine)
    p.rect(-n, y + 2, 2 * n + 1, 1, navy)
    for (let x = -n + 2; x <= n - 2; x += 6) {
      p.rect(x, y, 1, 3, ink)
      p.rect(x + 1, y, 2, 1, reef)
    }
  }
  box(p, -94, -50, 189, 5, ink, pine)
  p.rect(-92, -49, 185, 1, lit ? amber : sky)
  p.rect(-86, -45, 173, 2, ink)
  for (let x = -89; x < 90; x += 6) p.rect(x, -46, 3, 2, steel)
  for (const x of [-88, -26, 26, 88]) {
    box(p, x - 1, -47, 4, 15, ink, steel)
    box(p, x - 3, -53, 8, 6, ink, bay)
    p.rect(x - 2, -52, 6, 1, lit ? gold : mint)
    p.line(x, -31, x - 2, -29, ink)
  }
}
function tower(p: Pixel, lit: boolean) {
  const rim = lit ? gold : sky
  // 燕尾风向标
  p.rect(-1, -110, 3, 16, ink)
  p.line(-11, -106, 11, -106, ink)
  tile(p, gold, ink, [-14, -110], [-9, -106], [-14, -102], [-6, -104], [-6, -108])
  tile(p, amber, ink, [7, -109], [14, -106], [7, -103])
  p.star(0, -111, 2, rim)
  tile(p, navy, ink, [-30, -84], [-11, -99], [0, -103], [12, -99], [30, -84], [28, -78], [-27, -78])
  for (let i = 0; i < 4; i++) {
    const y = -98 + i * 4,
      w = 9 + i * 5
    p.rect(-w, y, w * 2 + 1, 2, pine)
    p.rect(-w, y, 3, 2, reef)
  }
  for (const s of [-1, 1]) {
    p.line(s * 3, -102, s * 28, -84, ink)
    p.line(s * 3, -101, s * 27, -84, reef)
    p.line(s * 4, -100, s * 13, -84, bay)
    box(p, s * 22 - 3, -88, 7, 47, ink, navy)
    p.rect(s * 22 - 2, -78, 1, 30, indigo)
    box(p, s * 22 - 4, -77, 9, 5, ink, pine)
    box(p, s * 22 - 5, -50, 11, 7, ink, pine)
    p.rect(s * 22 - 3, -49, 8, 1, rim)
  }
  box(p, -30, -85, 61, 6, ink, pine)
  p.rect(-28, -84, 57, 1, sky)
  box(p, -19, -80, 39, 38, ink, lit ? wine : plum)
  for (let x = -18; x <= 18; x += 4) p.rect(x, -79, 2, 35, navy)
  box(p, -30, -52, 61, 6, ink, steel)
  p.rect(-29, -51, 59, 1, lit ? gold : sky)
  disc(p, 0, -69, 22, ink, pine, reef, ink, steel, navy, ink)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    p.rect(Math.round(18 * Math.sin(a)) - 1, -70 + Math.round(18 * Math.cos(a)), 3, 2, rim)
  }
  box(p, -27, -45, 55, 43, ink, steel)
  box(p, -29, -45, 59, 5, ink, pine)
  for (const s of [-1, 1]) {
    const x = s * 22
    box(p, x - 3, -41, 7, 34, ink, navy)
    p.rect(x - 2, -40, 1, 31, pine)
    p.rect(x, -38, 1, 28, bay)
    box(p, x - 4, -12, 9, 8, ink, bay)
    box(p, x - 4, -43, 9, 6, ink, pine)
    p.rect(x - 3, -42, 7, 1, rim)
    box(p, x - 4, -34, 9, 12, ink, lit ? brown : navy)
    box(p, x - 3, -33, 7, 10, lit ? amber : pine, lit ? glow : steel)
    p.rect(x, -33, 1, 10, lit ? cream : indigo)
  }
  // 卷闸门正上方的号牌
  box(p, -18, -26, 37, 25, ink, plum)
  for (let i = 0; i < 6; i++) {
    p.rect(-17, -24 + i * 3, 35, 2, steel)
    p.rect(-16, -24 + i * 3, 31, 1, navy)
  }
  box(p, -19, -44, 39, 22, ink, rim)
  box(p, -17, -42, 35, 18, ink, pine)
  p.rect(-16, -41, 33, 16, bay)
  // 搪瓷数字的圆角在暗处也能和直角窗框区分开。
  for (const x of [-10, 2]) {
    const tone = lit ? cream : ice
    p.rect(x + 2, -40, 5, 2, tone)
    p.rect(x + 1, -39, 7, 2, tone)
    p.rect(x + 7, -38, 2, 10, tone)
    p.rect(x, -38, 2, x < 0 ? 10 : 5, tone)
    p.rect(x + 1, -29, 7, 2, tone)
    p.rect(x + 2, -28, 5, 2, tone)
    if (x > 0) p.rect(x + 1, -34, 7, 2, tone)
  }
  for (const x of [-14, 14]) for (const y of [-39, -27]) p.rect(x, y, 2, 1, rim)
  p.line(11, -24, 14, -22, ink)
  for (let i = 0; i < 3; i++) {
    const w = 28 + 3 * i
    box(p, -w, -7 + i * 2, 2 * w + 1, 3, ink, i === 0 ? indigo : steel)
    p.rect(-w + 3, -6 + i * 2, 5, 1, mauve)
  }
}
export function building(p: Pixel, lit: boolean) {
  sill(p, lit)
  eaves(p, lit)
  tower(p, lit)
  at(p, 0, -69, () => glass(p, lit))
}
export const halt = () =>
  sheet(
    {
      w: 192,
      h: 116,
      count: 9,
      columns: 3,
      paint(p, n) {
        at(p, 96, 116, () => {
          building(p, !!n)
          if (n) shimmer(p, n - 1)
        })
      },
    },
    { idle: [[0], 1], on: [cycle.map((k) => k + 1), 8] },
  )
