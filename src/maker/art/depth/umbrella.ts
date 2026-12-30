/** @file 天台上的伞。打开前角度由伞骨控制，开伞后的小幅晃动沿中轴传到伞沿。 */
import {
  at,
  tile,
  facet,
  orb,
  ink,
  milk,
  foam,
  gold,
  peach,
  red,
  rust,
  rose,
  wine,
  copper,
  mist,
  sheet,
  swing,
  type Pixel,
} from './paint.ts'

/** @brief 木柄带有画在漆面上的一颗星。 */
function grip(p: Pixel) {
  tile(
    p,
    copper,
    ink,
    [-2, -42],
    [2, -42],
    [2, -6],
    [5, -4],
    [8, -5],
    [9, -9],
    [12, -9],
    [13, -6],
    [11, -2],
    [7, 0],
    [2, -1],
    [-2, -4],
  )
  p.rect(-1, -42, 2, 37, peach)
  p.rect(-1, -42, 1, 34, gold)
  p.line(0, -5, 3, -2, gold)
  p.line(4, -2, 8, -2, gold)
  p.line(9, -3, 11, -6, milk)
  p.rect(10, -9, 2, 2, peach)
  p.star(0, -13, 2, gold)
}
/** @brief 展开时侧面的布拉成扇形，伞尖随之降低。 */
function canopy(
  p: Pixel,
  width: number,
  height: number,
  b: number,
  closed: boolean,
  blink: boolean,
  talking: boolean,
) {
  const w = width,
    h = height,
    a = Math.round(w * 0.42),
    m = Math.round(w * 0.24),
    r = Math.max(3, Math.round(h * 0.32))
  p.rect(-2, -h - 6, 5, 8, ink)
  p.rect(-1, -h - 5, 3, 6, copper)
  p.rect(-1, -h - 5, 1, 5, gold)
  orb(p, 0, -h - 6, 2, ink, milk)
  tile(
    p,
    red,
    ink,
    [-w, 1],
    [-w + 3, -r],
    [-a, -h + 3],
    [0, -h],
    [a, -h + 3],
    [w - 3, -r],
    [w, 1],
    [a + 2, -2],
    [a, 2],
    [0, 0],
    [-a, 2],
    [-a - 2, -2],
  )
  for (const flip of [false, true])
    at(p, 0, 0, flip, () => {
      facet(
        p,
        wine,
        [1, -h + 1],
        [a, -h + 4],
        [w - 4, -r],
        [w - 1, 0],
        [a + 1, -3],
        [a - 1, -r],
        [m, -h + 8],
      )
      p.line(0, -h, m, -h + 8, rose)
      p.line(m, -h + 8, a, -3, rust)
      p.line(a, -3, w - 2, 0, gold)
      p.line(0, -h + 1, a, -h + 4, rose)
      p.rect(a - 1, 0, 3, 2, gold)
      p.rect(w - 1, 1, 2, 2, ink)
      p.rect(w, 1, 1, 1, milk)
    })
  facet(p, rose, [0, -h + 1], [m - 1, -h + 8], [a - 1, -3], [-a + 1, -3], [-m + 1, -h + 8])
  facet(p, red, [0, -h + 3], [m - 1, -h + 9], [a - 1, -3], [-a + 1, -3], [-m + 1, -h + 11])
  p.line(1 - a, -2, 0, -4, milk)
  p.line(0, -4, a - 1, -2, milk)
  if (closed) {
    p.rect(-w + 2, -11, w * 2 - 3, 5, ink)
    p.rect(-w + 2, -10, w * 2 - 4, 3, wine)
    p.rect(-w + 2, -10, w * 2 - 4, 1, rose)
    orb(p, 3, -9, 2, rust, gold, milk)
  } else {
    p.rect(-3, -3, 6, 2, wine)
    p.rect(-2, -3, 4, 1, peach)
    p.star(w - 5, -r - 2, 1, milk)
  }
  const y = closed ? -17 : -9 + b
  const gap = closed ? 4 : 6
  for (const x of [-gap, gap]) {
    if (blink) p.rect(x - 2, y, 5, 1, ink)
    else {
      p.oval(x, y, 2, 3, ink)
      p.rect(x - 1, y - 1, 2, 2, milk)
    }
    p.rect(x + (x > 0 ? 1 : -3), y + 3, 3, 1, closed ? rose : peach)
  }
  if (talking && b <= 0) p.oval(0, y + 2, 1, 1, rust)
  else p.rect(-1, y + 1, 3, 1, rust)
}
export function umbrella() {
  const opened = swing.map((i) => i + 9)
  return sheet(
    {
      w: 72,
      h: 72,
      count: 19,
      paint(p, i) {
        const shut = i < 5,
          between = i >= 5 && i < 9,
          talk = i >= 14
        const b = shut ? i - 2 : talk ? i - 16 : between ? 0 : i - 11
        const w = shut ? 9 : between ? 10 + (i - 5) * 6 : 32
        const h = shut ? 37 : between ? 36 - (i - 5) * 4 : 22
        const y = shut ? 52 : between ? 50 - (i - 5) * 3 : 37 + b
        at(p, 36, 69, false, () => grip(p))
        at(p, 36, y, false, () => canopy(p, w, h, b, shut, Math.abs(b) === 2 && b > 0, talk))
        if (!shut && !between) {
          p.star(9, 18 + b, 2, mist)
          if (!b) p.star(52, 10, 3, foam)
        }
      },
    },
    {
      idle: [swing, 5],
      off: [swing, 5],
      on: [opened, 6],
      turnOn: [[5, 6, 7, 8, 9], 13, false],
      turnOff: [[9, 8, 7, 6, 5, 0], 15, false],
      speak: [swing.map((i) => i + 14), 9],
      talk: [swing.map((i) => i + 14), 9],
      unfold: [[0, 1, 2, 5, 6, 7, 8, 9, ...opened], 13, false, { 5: 'snap' }],
      shade: [opened, 6],
    },
  )
}
