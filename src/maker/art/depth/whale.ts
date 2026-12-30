/** @file 观测廊外的鲸。尾柄、胸鳍和鲸背的灯随同一次呼吸错开。 */
import { at, facet, tile, mist, foam, peach, milk, gold, type Pixel } from './paint.ts'
const low = '#102147',
  belly = '#346798',
  mid = '#1b4478',
  glow = '#57becc'

/** @brief 左侧为吻部。背上三盏航灯给靠近的船引路。 */
export function whale(p: Pixel, x: number, y: number, n: number) {
  const up = 2 - n,
    tail = up * 3
  at(p, x + up * 2, y + up, false, () => {
    // 远侧的胸鳍与尾鳍先进入水中，再盖上亮面。
    facet(p, low, [27, 26], [38, 31], [66, 50 - up], [58, 51 - up], [41, 45], [29, 38])
    tile(
      p,
      mid,
      low,
      [122, 12],
      [146, 11 + tail],
      [160, -1 + tail],
      [173, -3 + tail],
      [165, 2 + tail],
      [159, 11 + tail],
      [154, 14 + tail],
      [170, 20 + tail],
      [177, 27 + tail],
      [162, 24 + tail],
      [153, 23 + tail],
      [147, 17 + tail],
      [126, 19],
    )
    p.line(147, 11 + tail, 159, 1 + tail, glow)
    p.line(160, tail, 172, -3 + tail, mist)
    p.line(155, 15 + tail, 167, 20 + tail, belly)
    // 背鳍与弧背。
    facet(p, low, [82, 10], [96, 4], [106, 3], [102, 8], [112, 13])
    p.line(85, 9, 96, 4, glow)
    tile(
      p,
      mid,
      low,
      [0, 17],
      [6, 11],
      [15, 7],
      [32, 2],
      [54, 0],
      [76, 2],
      [98, 9],
      [118, 13],
      [132, 13 + up],
      [146, 11 + tail],
      [149, 17 + tail],
      [128, 21 + up],
      [111, 24],
      [85, 33],
      [64, 39],
      [42, 40],
      [25, 37],
      [13, 33],
      [4, 26],
      [0, 21],
    )
    facet(
      p,
      low,
      [1, 18],
      [12, 15],
      [42, 14],
      [70, 16],
      [111, 21],
      [128, 20 + up],
      [97, 28],
      [78, 35],
      [54, 40],
      [36, 39],
      [19, 35],
      [9, 30],
      [2, 22],
    )
    facet(
      p,
      belly,
      [3, 23],
      [17, 26],
      [32, 25],
      [44, 21],
      [37, 31],
      [98, 27],
      [74, 35],
      [56, 38],
      [39, 38],
      [24, 35],
      [13, 31],
    )
    for (let i = 0; i < 7; i++) p.line(8 + i * 4, 26 - (i % 3), 18 + i * 5, 32 + Math.min(6, i * 2), mid)
    p.line(4, 24, 17, 27, glow)
    p.line(17, 27, 32, 26, glow)
    p.line(33, 26, 42, 22, glow)
    p.rect(39, 24, 7, 1, low)
    p.line(2, 16, 15, 8, glow)
    p.line(16, 7, 32, 2, mist)
    p.line(33, 2, 54, 0, mist)
    p.line(55, 0, 76, 2, glow)
    p.line(77, 2, 99, 10, belly)
    for (const [a, b] of [
      [16, 12],
      [20, 9],
      [23, 13],
      [29, 9],
      [53, 7],
      [60, 5],
      [64, 10],
      [70, 8],
      [76, 12],
      [83, 10],
      [92, 15],
      [121, 16],
    ]) {
      p.rect(a, b, 3, 1, belly)
      p.rect(a + 2, b - 1, 1, 1, glow)
    }
    // 在远处仍可辨认的金色眼睛。
    p.oval(46, 19, 5, 3, mid)
    p.rect(42, 17, 8, 4, low)
    if (n === 4) p.line(44, 20, 48, 20, gold)
    else {
      p.rect(44, 18, 5, 2, peach)
      p.rect(45, 18, 3, 3, gold)
      p.rect(46, 18, 2, 2, low)
      p.rect(46, 18, 1, 1, milk)
    }
    tile(
      p,
      mid,
      low,
      [56, 24],
      [65, 21],
      [75, 24],
      [92, 34 - up],
      [108, 40 - up * 2],
      [114, 46 - up * 2],
      [98, 44 - up * 2],
      [76, 38 - up],
      [59, 30],
    )
    p.line(65, 21, 76, 25, belly)
    p.line(79, 27, 97, 37 - up, belly)
    p.line(76, 38 - up, 100, 44 - up * 2, glow)
    for (let i = 0; i < 3; i++) {
      const cx = 39 + i * 16,
        cy = i === 1 ? 1 : 2
      p.rect(cx - 4, cy - 2, 10, 3, low)
      p.rect(cx, cy - 9, 2, 8, low)
      p.rect(cx - 2, cy - 10, 6, 6, low)
      p.rect(cx - 1, cy - 9, 4, 4, gold)
      p.rect(cx, cy - 9, 2, 4, milk)
      p.rect(cx - 3, cy - 11, 8, 1, mid)
      p.rect(cx, cy - 12, 2, 1, mist)
      if (i === n - 1) p.star(cx, cy - 7, 4, foam)
      if (i !== 2) {
        p.line(cx + 3, cy - 7, cx + 8, cy - 5, mid)
        p.line(cx + 8, cy - 5, cx + 14, cy - 7, mid)
      }
    }
  })
}
