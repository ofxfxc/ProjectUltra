/** @file 暮色航路。一辆往公寓去的缆车和风把鱼吹胖的过程。 */
import {
  type Pixel,
  sheet,
  single,
  at,
  disc,
  box,
  tick,
  tile,
  ink,
  navy,
  dark,
  slate,
  wet,
  pearl,
  plum,
  bark,
  brick,
  coral,
  zest,
  peach,
  amber,
  gold,
  lamp,
  ocean,
  lake,
  teal,
  mint,
} from './ink.ts'

/** @brief 连续两根索道与客舱水平循环，乘客不随楼群一起移动。 */
export const cable = () =>
  single(384, 28, (p) => {
    p.rect(0, 0, 384, 1, '#54335b')
    p.rect(0, 4, 384, 1, '#7b4062')
    for (const [x, color] of [
      [54, ocean],
      [85, brick],
    ] as const) {
      for (const side of [-7, 7]) {
        disc(p, x + side, 2, 2, navy, slate, peach)
        p.line(x + side, 3, x, 9, navy)
      }
      p.rect(x - 8, 2, 17, 1, navy)
      p.rect(x - 1, 6, 3, 6, navy)
      box(p, x - 9, 9, 19, 17, navy, color)
      box(p, x - 12, 11, 25, 13, navy, color)
      p.rect(x - 11, 11, 23, 1, zest)
      p.rect(x - 11, 20, 23, 1, peach)
      for (const d of [-9, -4, 1, 6]) {
        p.rect(x + d, 13, 4, 6, navy)
        p.rect(x + d, 13, 4, 4, amber)
        p.rect(x + d, 13, 3, 2, gold)
      }
      p.rect(x - 6, 15, 2, 3, navy)
      p.rect(x + 2, 16, 2, 3, navy)
      p.rect(x - 9, 22, 3, 1, lamp)
      p.rect(x + 7, 22, 3, 1, lamp)
    }
  })

/** @brief 每一段布晚一个相位响应风，鳞片、尾巴和流苏跟着横截面一起移动。 */
export function streamer(p: Pixel, x: number, y: number, n: number, blue = false) {
  const drift = [0, 2, 4, 3, 0, -3, -4, -2]
  const upper = blue ? teal : zest,
    body = blue ? lake : coral,
    rim = blue ? ocean : brick,
    light = blue ? mint : gold
  for (let i = 0; i < 56; i++) {
    const k = x + i,
      d = drift[(n + 8 - (i >> 3)) % 8],
      a = y - Math.round((d * i) / 45) + Math.round(Math.sin(i / 14) * 3)
    let h = i < 18 ? 9 : i < 41 ? 9 - Math.floor((i - 17) / 5) : 5 + Math.floor((i - 41) / 2)
    if (i === 55) h -= 2
    const gap = i >= 47 ? Math.floor((i - 47) * 1.4) : 0
    for (let j = -h; j <= h; j++) {
      const r = Math.abs(j)
      if (r < gap) continue
      const bend = i - Math.round(Math.cos(j * 0.42) * 2)
      let c = j > 3 ? rim : j < -3 ? upper : body
      if (i <= 2) c = lamp
      if (i === 3 || i === 18 || i === 39 || i === 44) c = plum
      if (i === 17 || i === 19 || i === 40 || i === 43) c = light
      if (i > 19 && i < 39) {
        const v = (bend + (j < 0 ? 4 : 0)) % 7
        if (v === 0) c = rim
        if (v === 1) c = light
      }
      if (j === h - 1 || j === -h + 1) c = light
      if (r === h || i === 0 || i === 55 || (gap > 0 && gap === r)) c = ink
      p.rect(k, a + j, 1, 1, c)
    }
  }
  const eye = y + 1
  disc(p, x + 10, eye, 6, ink, lamp, light, plum, ink)
  disc(p, x + 8, eye - 1, 1, lamp)
  p.rect(x + 11, eye + 2, 2, 1, light)
  p.rect(x + 2, y + 4, 6, 1, ink)
  p.rect(x + 7, y + 3, 1, 1, ink)
}

export const windsock = () =>
  sheet(
    {
      w: 98,
      h: 94,
      count: 8,
      columns: 4,
      paint(p, i) {
        // 旗杆和绞盘
        box(p, 71, 9, 5, 81, ink, slate)
        p.rect(72, 10, 1, 77, peach)
        box(p, 68, 18, 12, 4, ink, wet)
        p.rect(69, 19, 9, 1, pearl)
        for (let u = 25; u < 77; u += 9) p.rect(72, u, 3, 1, dark)
        disc(p, 73, 8, 5, ink, bark, coral, zest, peach, lamp)
        p.rect(73, 3, 1, 2, amber)
        p.line(72, 19, 60, 16, ink)
        p.line(72, 19, 60, 34, plum)
        at(p, 60, 25, () => streamer(p, 0, 0, i), true)
        for (let n = 0; n < 3; n++) {
          const color = [lamp, zest, teal][n]
          for (let u = 0; u < 34; u++) {
            const y = 46 + n * 4 + Math.floor(Math.sin(u / 6 + (i * Math.PI) / 4) * (u / 9) + u / 3)
            p.rect(71 - u, y, 1, 2, color)
            p.rect(71 - u, y + 2, 1, 1, plum)
          }
        }
        p.line(73, 35, 94, 92, navy)
        p.line(74, 36, 95, 92, ink)
        tile(p, slate, ink, [62, 91], [70, 74], [76, 74], [86, 91])
        box(p, 65, 72, 16, 17, ink, navy)
        for (let v = 74; v < 88; v += 3) p.rect(67, v, 12, 1, slate)
        disc(p, 72, 81, 7, ink, brick, coral, plum, bark, ink, amber)
        box(p, 60, 88, 28, 6, ink, dark)
        p.rect(61, 89, 26, 1, zest)
        p.rect(62, 91, 23, 1, navy)
        for (const x of [62, 82]) p.rect(x, 88, 3, 2, peach)
      },
    },
    { idle: [tick, 10] },
  )
