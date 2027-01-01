/** @file 头像独立绘制。侧向面部给对话留一侧，卡片会以一倍像素使用同一个表情集。 */
import { expressions, type CloseUp } from '../expressions.ts'
import { type Pixel, at, k, disc, thread, seam, tile, sheet } from './ink.ts'

type Role = 'roan' | 'tin' | 'inch'
function look(p: Pixel, f: CloseUp, bird = false) {
  const { ink, bark, ice, deep, pool, jade } = k
  const { mood: m } = f,
    shut = f.blink || m === 'smile'
  if (shut) {
    const y = f.blink ? 2 : -1
    const d = f.blink ? -1 : 1
    p.rect(-3, y, 6, 2, ink)
    p.rect(-4, y + d, 2, 2, ink)
    if (!f.blink) p.rect(2, y + d, 2, 2, ink)
  } else {
    if (m === 'shock') p.oval(0, 0, 4, 5, k.paper)
    p.rect(-2, -3, 5, 7, ink)
    p.rect(-1, -2, 3, 7, ink)
    p.rect(-3, -3, 3, 2, ink)
    p.rect(-1, 2, 3, 2, bird ? k.ochre : pool)
    p.rect(-1, 3, 2, 1, bird ? k.sun : jade)
    p.rect(-1, 1, 3, 1, bird ? k.bark : deep)
    p.rect(0, -2, 2, 2, ice)
    if (m === 'angry') p.line(-4, -4, 3, -1, bark)
    else if (m === 'sad') {
      p.line(-4, -2, 1, -4, bark)
      p.rect(-2, 5, 3, 1, k.ice)
      p.rect(-2, 6, 1, 2, k.silver)
    } else if (m === 'shock') p.rect(-2, -7, 4, 1, bark)
  }
}

function cheeks(p: Pixel, f: CloseUp, bird: boolean) {
  const { ink, peach, paper, bark } = k
  for (const [i, x] of [15, 33].entries()) {
    at(p, x, 24, () => look(p, f, bird), i === 1)
    p.rect(x + (i ? 0 : -5), 29, 5, 2, peach)
    p.rect(x + (i ? 2 : -4), 29, 2, 1, k.light)
  }
  const h = f.mouth + (f.mood === 'shock' ? 1 : 0)
  if (bird) {
    tile(p, k.ochre, bark, [20, 29], [24, 26], [29, 29], [24, 32 + h])
    p.rect(23, 28, 3, 1, k.sun)
    p.line(21, 29, 27, 29, bark)
    if (h > 0) {
      p.rect(22, 30, 5, h, bark)
      p.rect(23, 29 + h, 3, 1, k.rose)
    }
  } else {
    p.oval(24, 27, 2, 1, bark)
    p.rect(23, 27, 2, 2, ink)
    p.rect(24, 26, 1, 1, paper)
    const x = 24,
      d = f.mood === 'sad' ? 1 : -1
    if (h > 0) {
      p.oval(x, 31, 3, h, ink)
      p.rect(x - 2, 31 + h - 1, 5, 1, k.rose)
      p.rect(x - 1, 31 - h, 2, 1, k.bone)
    } else {
      p.rect(x - 3, 31, 7, 1, bark)
      p.line(x - 4, 31 + d, x - 2, 31, bark)
      p.line(x + 2, 31, x + 4, 31 + d, bark)
    }
  }
}
function rabbit(p: Pixel, f: CloseUp, dark: boolean) {
  const { ink, black, port, slate, grape, lavender, iris, brick, bark, rose, apricot, peach } = k
  const rim = dark ? grape : ink
  const c = dark ? black : bark,
    b = dark ? ink : brick,
    r = dark ? port : rose
  const shine = dark ? iris : peach,
    tip = dark ? lavender : apricot
  tile(p, r, rim, [5, 15], [2, 6], [3, 2], [8, 2], [14, 6], [17, 12])
  p.line(5, 4, 10, 12, shine)
  p.line(6, 3, 11, 11, tip)
  for (const y of [7, 9]) {
    p.line(4, y, 12, y - 2, c)
    p.line(5, y - 1, 11, y - 3, dark ? iris : k.honey)
  }
  tile(
    p,
    r,
    rim,
    [21, 9],
    [26, 3],
    [34, 3],
    [39, 6],
    [42, 10],
    [42, 15],
    [38, 14],
    [34, 11],
    [31, 14],
    [29, 17],
  )
  p.line(25, 7, 32, 4, shine)
  p.line(33, 4, 38, 7, tip)
  tile(p, c, c, [31, 10], [34, 8], [37, 9], [40, 13], [34, 10], [31, 15])
  p.oval(20, 22, 19, 16, rim)
  p.oval(20, 22, 18, 15, c)
  p.oval(21, 19, 17, 13, b)
  p.oval(21, 17, 16, 10, r)
  p.line(7, 13, 15, 8, shine)
  p.rect(15, 8, 9, 2, shine)
  p.rect(13, 9, 5, 1, tip)
  p.rect(8, 13, 3, 1, tip)
  p.oval(23, 25, 16, 12, rim)
  p.oval(23, 25, 15, 11, dark ? black : k.bone)
  p.oval(24, 30, 11, 5, dark ? black : k.paper)
  if (dark) {
    for (const x of [15, 32]) {
      if (f.blink) p.rect(x - 3, 26, 7, 1, k.mint)
      else if (f.mood === 'smile') {
        p.line(x - 3, 25, x, 22, k.mint)
        p.line(x, 22, x + 3, 25, k.mint)
      } else if (f.mood === 'angry')
        p.line(x === 15 ? x - 3 : x + 3, 22, x === 15 ? x + 2 : x - 2, 25, k.mint)
      else if (f.mood === 'sad') {
        p.line(x === 15 ? x - 2 : x + 2, 25, x === 15 ? x + 2 : x - 2, 23, k.mint)
        p.rect(x, 27, 1, 2, k.ice)
      } else p.star(x, 24, f.mood === 'shock' ? 6 : 4, k.mint)
    }
    seam(p, [19, 31], [29, 31 + f.mouth], k.silver, 0, 1, 1)
    if (f.mouth) p.rect(22, 30, 4, 1, k.mint)
    thread(p, [6, 18], [0, 38], [21, 36], slate)
  } else cheeks(p, f, false)
  tile(
    p,
    r,
    c,
    [6, 22],
    [9, 14],
    [17, 11],
    [27, 12],
    [34, 15],
    [36, 18],
    [29, 16],
    [23, 20],
    [22, 17],
    [18, 20],
    [18, 17],
    [13, 19],
    [14, 16],
    [10, 20],
  )
  p.line(11, 14, 19, 12, shine)
  p.rect(12, 14, 4, 1, tip)
  p.line(23, 13, 28, 14, shine)
  p.rect(20, 16, 2, 1, shine)
  p.rect(10, 22, 1, 4, shine)
  disc(p, 6, 24, 5, ink, dark ? grape : k.rust, c, dark ? slate : k.honey)
  p.rect(4, 23, 2, 1, k.bone)
  p.rect(7, 25, 1, 1, ink)
  if (dark) seam(p, [20, 9], [32, 14], iris, 1, 1, 2)
}

function bird(p: Pixel, f: CloseUp) {
  const { ink, iron, blue, zinc, silver, ice } = k
  tile(p, k.rose, ink, [17, 11], [10, 3], [14, 2], [23, 6], [27, 2], [32, 2], [27, 11])
  p.line(15, 4, 20, 8, k.peach)
  p.oval(22, 23, 18, 15, ink)
  p.oval(22, 23, 17, 14, k.ochre)
  p.oval(23, 23, 16, 13, k.honey)
  p.oval(24, 25, 14, 11, k.bone)
  cheeks(p, f, true)
  tile(p, iron, ink, [3, 19], [7, 9], [13, 6], [30, 6], [36, 9], [39, 18], [22, 19])
  p.oval(19, 12, 13, 5, blue)
  p.oval(14, 12, 7, 5, zinc)
  p.rect(12, 7, 4, 9, silver)
  p.line(10, 9, 19, 7, ice)
  p.rect(25, 8, 5, 1, zinc)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++) {
      const x = 9 + i * 5 + j,
        y = 10 + j * 4
      p.rect(x, y, 3, 2, i === 1 ? blue : k.lead)
      p.rect(x + 1, y + 2, 2, 1, i < 3 ? ice : zinc)
    }
  tile(p, k.lead, ink, [2, 20], [3, 16], [20, 17], [39, 15], [41, 18], [24, 20], [13, 20])
  p.line(7, 17, 18, 18, silver)
  p.line(21, 18, 35, 17, zinc)
  p.rect(10, 17, 6, 1, ice)
  disc(p, 7, 19, 5, ink, k.rust, k.honey)
  p.rect(5, 17, 2, 2, k.bone)
  p.rect(8, 20, 2, 1, k.bark)
}
/** @brief 表情和口型分别由文本指令和打字节奏提供。 */
export function cameo(p: Pixel, who: Role, f: CloseUp) {
  const cloth =
    who === 'roan'
      ? [k.deep, k.teal, k.jade]
      : who === 'tin'
        ? [k.bark, k.rose, k.peach]
        : [k.black, k.grape, k.iris]
  tile(p, cloth[0], k.ink, [3, 43], [7, 37], [21, 32], [33, 34], [40, 43])
  tile(p, cloth[1], k.ink, [5, 35], [12, 31], [35, 32], [37, 38], [29, 42], [14, 41], [6, 39])
  p.line(9, 38, 22, 40, cloth[2])
  p.rect(11, 39, 5, 1, k.ice)
  disc(p, 25, 40, 3, k.ink, k.rust, k.honey, k.bone)
  at(p, 0, f.tilt, () => (who === 'tin' ? bird(p, f) : rabbit(p, f, who === 'inch')))
}
const face = (who: Role) => expressions(sheet, (p, f) => cameo(p, who, f))
export const runnerFace = () => face('roan')
export const birdFace = () => face('tin')
export const inchFace = () => face('inch')
