/** @file 两场天光。太阳、远山和星空在同一张底片，云和楼群各有自己的滚动速度。 */
import { type Pixel, random, sheet, wrap, disc, white, lamp, gold, peach, pink } from './ink.ts'

/** @brief 在天空色带交界处交错一行像素。保留 2 倍放大后的台阶感。 */
function sky(p: Pixel, night: boolean) {
  const colors = night
    ? [
        '#100f38',
        '#151549',
        '#181b56',
        '#1b2465',
        '#232d73',
        '#2d4186',
        '#395899',
        '#3c6aac',
        '#4084ba',
        '#44a0c8',
        '#6dc1ce',
        '#96dcda',
        '#c1f2dd',
      ]
    : [
        '#242158',
        '#332960',
        '#493679',
        '#674389',
        '#934990',
        '#be5592',
        '#de6186',
        '#ef6c7e',
        '#fa8175',
        '#ff956d',
        '#ffb070',
        '#ffcd79',
        '#ffe48a',
      ]
  const c = colors.at(-1)!
  p.rect(0, 0, 384, 216, c)
  for (let i = colors.length - 2; i >= 0; i--) {
    const y = (i + 1) * 7
    p.rect(0, 0, 384, y, colors[i])
    for (let x = i % 2; x < 384; x += 2) p.rect(x, y, 1, 1, colors[i])
  }
  const r = random(137)
  for (let i = 0; i < 97; i++) {
    const x = 3 + ~~(r() * 378),
      y = 3 + ~~(r() * (night ? 62 : 37))
    const k = colors[Math.min(12, Math.floor(y / 7) + 2)]
    if (i % 9 === 1) {
      p.star(x, y, 2, k)
      p.star(x, y, 1, i % 2 ? gold : '#b5d8fa')
      p.rect(x, y, 1, 1, white)
    } else p.rect(x, y, 1, 1, i % 3 ? k : '#f9d4cb')
  }
  const x = 247,
    y = 55
  for (let d = 41; d > 22; d--) {
    for (let j = -d; j <= d; j++) {
      const h = ~~Math.sqrt(d * d - j * j)
      const k = Math.min(12, Math.floor((j + y) / 7) + Math.ceil((42 - d) / 5))
      if ((j + d) % 5 || d < 35) p.rect(x - h, y + j, h * 2 + 1, 1, colors[k])
    }
  }
  if (night) {
    disc(p, x, y, 24, '#83e1ea', '#e1fff3', white)
    for (let j = -20; j <= 20; j++) {
      const a = Math.floor(Math.sqrt(400 - j * j))
      p.rect(x - 6 - a, y - 5 + j, 2 * a + 1, 1, colors[Math.min(12, Math.floor((y + j - 5) / 7) + 2)])
    }
  } else {
    disc(p, x, y, 24, peach, gold, lamp)
    for (let j = -21; j <= 21; j++) {
      const k = Math.floor(Math.sqrt(456 - j * j))
      p.rect(x - k, y + j, k * 2 + 1, 1, j > 15 ? '#ffdf82' : j > 2 ? '#ffef9c' : lamp)
    }
    for (const j of [7, 13, 17, 20])
      p.rect(x - 24, y + j, 50, 1, colors[Math.min(11, Math.floor((y + j) / 7) + 1)])
  }
  for (let i = 0; i < 65; i++) {
    const a = ~~(r() * 384),
      b = 22 + ~~(r() * 59)
    if (Math.abs(a - x) < 34 && b < 66) continue
    wrap(p, a, b, r() * 33 + 4, 1, colors[Math.min(12, Math.floor(b / 7) + 1)])
  }
  for (let row = 0; row < 3; row++) {
    const shade = (night ? ['#4599c3', '#3677ab', '#325585'] : ['#ee8285', '#ca687e', '#9e5379'])[row]
    for (let u = 0; u < 384; u++) {
      const k = (Math.PI * 2 * u) / 384
      const h =
        77 +
        row * 10 +
        Math.floor(
          Math.sin(k * 3 + row * 4) * 6 +
            Math.sin(k * 6 - 0.6 * row) * 5 +
            Math.sin(k * 17 + row) * 1.2 +
            r() * 1.5,
        )
      p.rect(u, h, 1, 216 - h, shade)
    }
  }
}
/** @brief 远处的日月起落由图集标签切换。 */
export const horizon = () =>
  sheet({ w: 384, h: 216, count: 2, paint: (p, i) => sky(p, !!i) }, { idle: [[0], 1], night: [[1], 1] })
/** @brief 像素云的边缘在 384 列循环，长短不同的亮线为物件运动留出节奏。 */
export const cirrus = () =>
  sheet(
    {
      w: 384,
      h: 90,
      count: 2,
      paint(p, night) {
        const r = random(872)
        for (const [x, y, w] of [
          [19, 22, 42],
          [116, 35, 24],
          [289, 44, 24],
          [358, 26, 40],
          [203, 52, 17],
          [48, 66, 48],
          [140, 56, 18],
          [365, 71, 72],
        ]) {
          const h = ~~(w * 0.26)
          for (let k = -w; k < w; k++) {
            const a = Math.abs(k / w)
            const wave = Math.sin((x + k) * 0.2) + Math.sin((x + k) * 0.53) * 0.39
            const t = Math.max(1, ~~((1 - a) * (h + wave * 3)) + ~~(r() * 2))
            wrap(
              p,
              x + k,
              y - t,
              1,
              t,
              night ? (y > 45 ? '#4887bb' : '#314b8d') : y > 45 ? '#f78d85' : '#c26996',
            )
            wrap(
              p,
              x + k,
              y,
              1,
              1,
              night ? (y > 45 ? '#a0e8da' : '#638cc6') : y > 45 ? '#ffd685' : '#ff947b',
            )
          }
          for (let i = 0; i < 8; i++)
            wrap(
              p,
              x + ~~((r() - 0.55) * w * 2),
              y + ~~(r() * 5),
              r() * w + 3,
              1,
              night ? (i % 3 ? '#73b0ce' : '#5588bf') : i % 3 ? peach : pink,
            )
        }
      },
    },
    { idle: [[0], 1], night: [[1], 1] },
  )
