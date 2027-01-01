/** @file 开场的灯影湾。与天台共享城镇和潮汐，栏杆近处改成斜着伸入海里的栈桥。 */
import {
  type Pixel,
  type Dot,
  k,
  at,
  tile,
  facet,
  seam,
  thread,
  disc,
  loop,
  random,
  sway,
  sheet,
} from './ink.ts'
import { skyline, glimmer } from './bight.ts'
import { wash } from './glow.ts'
import { cameo } from './portrait.ts'
import { parasol } from './parasol.ts'

function tide(p: Pixel, i: number) {
  skyline(p)
  glimmer(p, i)
  wash(p, 0, 130, 384, 86, ['#292250', '#221c42', '#100f26', '#100b20'])
  const r = random(1006)
  for (let j = 0; j < 309; j++) {
    const x = Math.floor(r() * 360),
      y = 130 + Math.floor(r() * 74),
      w = Math.floor(r() * 15 + 2)
    const rim = Math.abs(x - 229) < 32 + r() * 11
    p.rect(x, y, w, 1, rim ? (j % 3 ? k.mauve : k.pink) : j % 4 === 1 ? k.night : k.slate)
  }
  for (let j = 0; j < 21; j++) {
    const n = (j + i) & 7
    const x = 186 + Math.floor(r() * 65),
      y = 133 + Math.floor(r() * 49)
    if (n < 6) p.rect(x + n * 2, y, n + 3, 1, j % 4 ? k.apricot : k.bone)
  }
  p.c.light(234, 119, 74, 91, [18, 0, 12])
}

function pier(p: Pixel) {
  const { ink, slate, night, grape, mauve, plum, light, apricot } = k
  for (const x of [205, 236, 276, 319, 368]) {
    p.rect(x, 155, 12, 61, ink)
    p.rect(x, 158, 2, 58, plum)
  }
  tile(p, ink, ink, [171, 161], [383, 139], [383, 215], [284, 215], [171, 173])
  facet(p, night, [171, 160], [383, 140], [383, 215], [318, 215])
  const r = random(31)
  for (let j = 0; j < 16; j++) {
    const x = 171 + 13 * j,
      y = 160 - Math.round(1.2 * j),
      x2 = Math.min(383, x + 144)
    const dy = Math.round((x2 - x) * 0.38)
    p.line(x, y, x2, y + dy, ink)
    p.line(x + 2, y + 2, x2, Math.min(215, y + 2 + dy), j % 3 === 1 ? grape : slate)
    for (let n = 0; n < 9; n++) {
      const q = Math.floor((x2 - x) * r() * 0.72),
        a = x + q + 1,
        b = y + Math.round(q * 0.38) + 2
      const dx = Math.min(383 - a, Math.floor(r() * 17 + 2))
      p.line(a, b, a + dx, b + Math.round(dx * 0.38), j < 9 && n % 3 === 2 ? mauve : slate)
    }
  }
  p.line(171, 160, 383, 140, apricot)
  p.line(171, 161, 383, 141, light)
  p.line(171, 167, 300, 215, mauve)
  p.line(171, 161, 313, 215, light)
  p.line(171, 163, 308, 215, plum)
  for (const x of [199, 239, 373]) {
    const y = x === 199 ? 147 : x === 239 ? 136 : 121
    p.rect(x - 5, y, 11, 19, ink)
    p.rect(x - 4, y, 3, 18, plum)
    p.oval(x, y, 5, 2, k.pink)
    p.oval(x, y - 1, 4, 1, k.apricot)
    p.oval(x + 1, y - 1, 2, 1, k.mauve)
    p.rect(x - 5, y + 1, 1, 13, k.rose)
    for (let i = 0; i < 3; i++) p.line(x - 5, y + 6 + i * 2, x + 5, y + 3 + i * 2, grape)
  }
  thread(p, [198, 149], [224, 160], [239, 139], k.black)
  thread(p, [239, 139], [310, 146], [373, 124], k.black)
  p.c.light(257, 166, 77, 26, [61, 13, 13])
}

/** @brief 同一个表情画笔用在头像和封面，动作缩略图与标题角色保持一致。 */
export function shadow(p: Pixel, i: number) {
  const { ink, black, grape, iris, lavender, port, plum, slate, light, pink } = k
  const s = sway[i],
    d = Math.sign(s)
  p.oval(10, 1, 32, 5, ink)
  p.oval(4, 1, 22, 4, black)
  for (const x of [-9, 9]) {
    tile(p, black, iris, [x - 4, -19], [x + 4, -18], [x + 5, -3], [x - 4, -1])
    p.oval(x - 2, -2, 7, 3, grape)
    p.oval(x - 2, -2, 6, 2, black)
  }
  at(p, 0, d, () => {
    tile(p, black, grape, [-13, -36], [15, -40], [22, -17], [12, -12], [0, -10], [-21, -12])
    tile(p, ink, slate, [1, -34], [14, -34], [21, -17], [8, -13])
    p.line(-13, -34, -18, -15, lavender)
    p.line(-5, -26, -8, -15, slate)
    seam(p, [-19, -14], [1, -12], iris, i)
    seam(p, [1, -12], [20, -18], iris, i)
    for (const y of [-21, -16]) disc(p, 0, y, 1, iris, lavender)
    const stream: Dot[] = [
      [12, -36],
      [30, -31],
      [48, -32 + s],
      [60, -41 + s],
      [56, -33 + s],
      [65, -30 + s],
      [50, -24 + s],
      [41, -23 + s],
      [24, -25],
      [13, -30],
    ]
    tile(p, plum, lavender, ...stream)
    facet(p, port, [20, -30], [46, -26 + s], [64, -30 + s], [50, -24 + s], [41, -23 + s], [24, -25])
    thread(p, [17, -34], [44, -20 + s], [55, -34 + s], pink)
    seam(p, [41, -25 + s], [58, -29 + s], light, i)
    tile(p, black, iris, [-8, -33], [-19, -28], [-28, -34], [-25, -25], [-16, -21], [-10, -24])
    thread(p, [14, -29], [27, -11], [32, -24 - s], iris)
    thread(p, [14, -28], [27, -8], [32, -21 - s], grape)
    disc(p, 32, -23 - s, 4, iris, ink, black)
    at(p, 21, -72, () => cameo(p, 'inch', { mood: '', mouth: 0, blink: i === 5, tilt: d }), true)
  })
}

export function poster(p: Pixel, i: number) {
  tide(p, i)
  pier(p)
  p.c.light(307, 132, 48, 41, [20, 22, 74])
  const d = Math.sign(sway[i])
  at(p, 313, 185, () => shadow(p, i))
  at(p, 288, 75 + d, () => parasol(p, i))
  disc(p, 288, 154 + d, 6, k.grape, k.iris, k.black)
  p.line(285, 152 + d, 288, 151 + d, k.lavender)
  thread(p, [249, 36], [243, 76], [265, 106], k.sand)
  thread(p, [265, 106], [293, 151 + sway[i]], [249, 167], k.honey)
  thread(p, [249, 167], [208, 181], [230, 192], k.apricot)
  thread(p, [230, 192], [290, 212], [345, 162 - sway[i]], k.honey)
  for (const [j, [x, y]] of [
    [253, 82],
    [265, 106],
    [273, 131],
    [249, 167],
    [230, 192],
    [295, 193],
    [345, 162 - sway[i]],
  ].entries()) {
    const v = (i + j * 7) & 7
    p.star(x, y, v === 0 ? 4 : v < 4 ? 2 : 1, k.sand)
    if (v < 3) p.c.light(x, y, 11, 12, [46, 26, 2])
  }
}
export const cover = () =>
  sheet({ w: 384, h: 216, count: 8, columns: 4, paint: poster }, { idle: [loop, 5] })
