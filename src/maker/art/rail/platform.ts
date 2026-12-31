/** @file 十六块长条石拼成的站台和暮燕号车厢地板。格子的边线与防滑条共用地图的 12 像素节距。 */
import {
  type Pixel,
  sheet,
  box,
  facet,
  wrap,
  random,
  crest,
  ink,
  tar,
  navy,
  bay,
  steel,
  indigo,
  mauve,
  plum,
  wine,
  brown,
  rust,
  amber,
  gold,
  glow,
  mint,
  pine,
  reef,
} from './ink.ts'

export type Zone = 'platform' | 'cabin' | 'terminus'
/** @brief 把能走的行列交给寻路网格。列和行从零计数。 */
export function passable(where: Zone, x: number, y: number) {
  return where === 'cabin'
    ? x >= 2 && x < 30 && y >= 10 && y < 16
    : x >= 1 && x < 31 && y >= 10 && y < 16
}
function track(p: Pixel, y: number, late: boolean) {
  p.rect(0, y, 384, 16, ink)
  for (let x = 0; x < 384; x += 12) {
    p.rect(x + 1, y + 1, 7, 15, navy)
    p.rect(x + 1, y + 1, 1, 14, steel)
    p.rect(x + 2, y + 2, 4, 2, tar)
    p.rect(x + 6, y + 9, 3, 2, steel)
  }
  p.rect(0, y + 5, 384, 5, tar)
  p.rect(0, y + 5, 384, 1, late ? indigo : mauve)
  p.rect(0, y + 6, 384, 1, steel)
  p.rect(0, y + 8, 384, 1, ink)
  for (let x = 0; x < 384; x += 48) {
    p.rect(x, y + 4, 4, 4, navy)
    p.rect(x + 1, y + 5, 2, 1, indigo)
  }
}
function edge(p: Pixel, late: boolean) {
  p.rect(0, 12, 384, 9, navy)
  p.rect(0, 13, 384, 1, indigo)
  p.rect(0, 16, 384, 1, late ? reef : rust)
  p.rect(0, 17, 384, 2, late ? pine : amber)
  for (let x = 0; x < 384; x += 6) {
    p.rect(x + 2, 16, 2, 1, late ? mint : glow)
    p.rect(x + 2, 18, 2, 1, late ? reef : gold)
  }
  p.rect(0, 92, 384, 1, navy)
  p.rect(0, 93, 384, 6, late ? navy : steel)
  p.rect(0, 96, 384, 1, late ? steel : indigo)
  p.rect(0, 99, 384, 2, ink)
  for (let x = 0; x < 384; x += 24) {
    p.rect(x, 93, 1, 6, tar)
    if ((x / 24) % 4 === 2) box(p, x + 5, 93, 12, 5, navy, late ? pine : wine)
  }
}
/** @brief 石板上的映光由种子决定。光照和损坏层分别落笔，雨后留下不完整的倒影。 */
function flagstones(p: Pixel, late: boolean) {
  const r = random(96)
  const shades = late
    ? ['#292852', '#28284e', '#26234d', '#29264e']
    : ['#48355b', '#50365b', '#4b3255', '#49375b']
  const rim = late ? steel : '#624469'
  p.rect(0, 19, 384, 73, late ? navy : '#312444')
  for (let y = 0; y < 6; y++) {
    for (let x = (y % 2) * -16; x < 384; x += 32) {
      wrap(p, x + 1, 21 + y * 12, 31, 11, shades[Math.floor(r() * 4)])
      wrap(p, x + 2, 21 + y * 12, 29, 1, rim)
      for (let i = 0; i < 4; i++) {
        const xx = x + 2 + r() * 23,
          yy = 23 + y * 12 + r() * 7
        wrap(p, xx, yy, i % 2 ? 4 : 1, 1, i % 2 ? rim : late ? navy : steel)
      }
      if (r() > 0.77) {
        const a = 2 + Math.round(r() * 10)
        wrap(p, x + a, 31 + y * 12, 3, 1, navy)
        wrap(p, x + a + 3, 30 + y * 12, 2, 1, navy)
        wrap(p, x + a + 5, 29 + y * 12, 5, 1, navy)
      }
    }
  }
  // 柱子在帧外的透影。
  const shade = late ? '#201e40' : '#392c4e'
  for (const x of [15, 137, 356]) {
    facet(p, shade, [x - 10, 21], [x + 9, 21], [Math.max(1, x - 3), 92], [Math.max(0, x - 30), 92])
    for (let y = 0; y < 6; y++)
      p.rect(
        Math.max(0, x - 11 - y * 3),
        20 + y * 12,
        x > 25 ? 19 + y : Math.max(3, 16 - y * 2),
        1,
        navy,
      )
  }
  // 车门与窗的余光。
  const sources = late ? [90, 228, 243, 260] : [12, 32, 53, 82, 106, 129, 161, 264, 291]
  for (const x of sources) {
    const wide = x === 82 || x === 291 || x === 228
    const rows = wide ? 48 : 18
    for (let i = 0; i < rows; i++) {
      const y = Math.floor(r() * (wide ? 67 : 29))
      const a = x + (r() - 0.5) * (y * 0.33 + (wide ? 38 : 12))
      const pick = r()
      const color = late
        ? pick > 0.87
          ? reef
          : pick > 0.6
            ? pine
            : steel
        : pick > 0.89
          ? amber
          : pick > 0.58
            ? '#af5861'
            : '#864967'
      wrap(p, a, 21 + y, 1 + r() * (wide ? 11 : 5), 1, color)
    }
  }
  for (const x of [15, 365]) {
    p.rect(x, 21, 4, 71, tar)
    p.rect(x + 1, 21, 1, 71, late ? steel : indigo)
    for (let i = 0; i < 6; i++) p.rect(x + 1, 25 + i * 12, 2, 2, navy)
  }
}
function hall(p: Pixel) {
  p.rect(0, 0, 384, 108, ink)
  for (let y = 0; y < 12; y++) {
    p.rect(15, 2 + y * 8, 354, 7, y % 3 ? brown : plum)
    p.rect(15, 7 + y * 8, 354, 1, wine)
    for (let x = 25 + (y % 3) * 28; x < 358; x += 84) {
      p.rect(x, 2 + y * 8, 1, 7, ink)
      p.rect(x + 2, 4 + y * 8, 1, 1, rust)
      p.rect(x + 7, 3 + y * 8, 31, 1, plum)
    }
  }
  box(p, 15, 35, 354, 40, ink, plum)
  box(p, 16, 36, 352, 38, amber, wine)
  box(p, 17, 37, 350, 36, navy, '#753048')
  box(p, 20, 40, 344, 30, rust, '#672647')
  for (let x = 24; x < 364; x += 12) {
    for (const y of [39, 71]) {
      p.line(x - 4, y, x, y - 2, rust)
      p.line(x, y - 2, x + 4, y, rust)
      p.line(x - 4, y, x, y + 2, rust)
      p.line(x, y + 2, x + 4, y, rust)
      p.rect(x, y, 1, 1, gold)
    }
  }
  for (const x of [49, 121, 192, 263, 335]) {
    p.line(x - 17, 55, x, 43, brown)
    p.line(x + 17, 55, x, 43, brown)
    p.line(x - 17, 55, x, 67, brown)
    p.line(x + 17, 55, x, 67, brown)
    crest(p, x, 55, rust, amber)
  }
  for (const x of [8, 361]) {
    box(p, x, 0, 15, 99, navy, bay)
    box(p, x + 3, 1, 9, 93, ink, pine)
    for (let y = 5; y < 96; y += 11) box(p, x + 4, y, 7, 7, navy, bay)
  }
  p.rect(11, 95, 362, 6, navy)
  p.rect(12, 96, 360, 1, amber)
  p.rect(14, 97, 356, 1, wine)
  p.rect(16, 99, 352, 1, pine)
}
export function platform(p: Pixel, where: Zone) {
  if (where === 'cabin') return hall(p)
  const late = where === 'terminus'
  track(p, 0, late)
  track(p, 100, late)
  flagstones(p, late)
  edge(p, late)
}
/** @brief 玻璃里的灯带沿砖的缝隙断开。重返房间时直接切换静态画格。 */
export function shine(p: Pixel) {
  const r = random(911)
  for (const cx of [151, 177, 219, 261, 287]) {
    const mid = cx === 219
    for (let step = 0; step < (mid ? 57 : 27); step++) {
      const y = 22 + Math.floor(r() * (mid ? 62 : 34))
      if (y % 12 === 0) continue
      const dx = Math.floor((r() - 0.5) * (28 - (y - 22) * 0.18))
      const shade = y < 47 && Math.abs(dx) < 7
      const x = cx + dx
      const w = Math.floor(r() * 6 + 1)
      p.rect(x, y, w, 1, shade ? brown : plum)
      if (shade && step % 3 === 0) p.rect(x, y, Math.max(1, w - 2), 1, step % 2 ? amber : rust)
    }
  }
  for (let x = 133; x < 307; x += 13) p.rect(x, 17, 9, 1, gold)
}
export const path = () =>
  sheet(
    {
      w: 384,
      h: 116,
      count: 4,
      paint(p, n) {
        platform(p, n === 0 ? 'platform' : n === 1 ? 'cabin' : 'terminus')
        if (n === 3) shine(p)
      },
    },
    { idle: [[0], 1], cabin: [[1], 1], terminus: [[2], 1], lit: [[3], 1] },
  )
