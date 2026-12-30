/** @file 岬角的两位邮差。肖像、场景小人和战斗立绘复用面部和羽毛的像素画笔。 */
import { facet, Pixel } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'

export const ink = '#100d25',
  coal = '#241935',
  navy = '#232b52',
  steel = '#364e77',
  sky = '#89deeb',
  mint = '#99fff2'
export const plum = '#65325c',
  red = '#d53259',
  pink = '#ff6570',
  orange = '#ff954e',
  gold = '#ffd474',
  paper = '#fff5cb',
  white = '#fffdef'

/** @brief 剪纸鸟。wing 为折线高度，每次拍翅都改变轮廓和亮暗面。 */
export function gull(p: Pixel, wing: number, open = false, blink = false) {
  const h = -Math.round(wing * 12)
  facet(p, ink, [-4, 1], [-15, h - 4], [0, h + 1], [5, 3])
  facet(p, steel, [-3, 0], [-12, h - 3], [-1, h + 1], [5, 2])
  facet(
    p,
    ink,
    [-13, 6],
    [-8, 0],
    [3, -1],
    [7, -6],
    [10, -5],
    [14, -1],
    [10, 1],
    [7, 1],
    [1, 6],
    [-6, 5],
    [-13, 8],
    [-9, 4],
  )
  facet(p, paper, [-11, 4], [-6, 0], [5, 0], [0, 5], [-6, 4], [-11, 6], [-7, 3])
  facet(p, sky, [-4, 3], [4, 0], [1, 5], [-4, 4])
  facet(p, white, [0, 2], [7, -5], [10, -4], [9, 0], [4, 3])
  p.rect(7, -3, 2, blink ? 1 : 2, ink)
  p.rect(6, 0, 2, 1, pink)
  facet(p, gold, [10, -4], [13, -1], [10, 0])
  if (open) {
    p.line(10, 0, 12, 1, ink)
    p.line(10, 1, 11, 2, orange)
  }
  p.line(3, -1, 5, 2, red)
  p.line(4, -1, 6, 2, pink)
  facet(p, ink, [-2, 4], [-12, h - 4], [3, -1], [3, 1])
  facet(p, wing < -0.2 ? steel : mint, [-2, 3], [-10, h - 2], [2, 0])
  p.line(-10, h - 2, 2, 0, white)
  p.line(-2, 3, 2, 0, paper)
}

/** @brief 小邮差有一顶大到能当船的帽子。面部的钟摆和帽徽跟着说话动作改变。 */
export function tockFace(p: Pixel, blink: boolean, speaking: boolean, tilt = 0) {
  p.oval(0, 0, 10, 9, ink)
  p.oval(0, 0, 9, 8, red)
  p.oval(0, 1, 8, 7, gold)
  p.oval(0, 1, 7, 6, coal)
  p.oval(0, 0, 6, 5, ink)
  for (const i of [-1, 1]) {
    const x = i * 3
    p.rect(x - 1, blink ? 2 : -1, 2, blink ? 1 : 4, mint)
    p.rect(x - 1, blink ? 2 : -1, 2, 1, white)
    p.rect(x + i, 3, 2, 1, red)
    p.rect(i * 10 - 1, -1, 3, 5, ink)
    p.rect(i * 10, 0, 1, 2, orange)
  }
  if (speaking) {
    p.rect(-1, 3, 3, 2, pink)
    p.rect(0, 4, 1, 1, gold)
  } else p.rect(-1, 4, 2, 1, sky)
  p.rect(-9, 6, 3, 1, orange)
  p.rect(6, 6, 3, 1, orange)
  cap(p, tilt)
}

/** @brief 红色邮帽可单独留在栈桥上。 */
export function cap(p: Pixel, tilt: number) {
  const c = p.c
  c.save()
  c.translate(tilt, -4)
  facet(p, ink, [-11, -5], [-9, -10], [0, -13], [9, -10], [12, -6], [9, -2], [9, 0], [0, 1], [-9, 0])
  facet(p, red, [-10, -6], [-8, -9], [0, -12], [9, -9], [10, -6], [7, -3], [-8, -3])
  p.line(-8, -8, -1, -11, pink)
  p.line(1, -11, 7, -9, pink)
  p.rect(-9, -4, 18, 3, navy)
  p.rect(-9, -4, 18, 1, orange)
  p.line(-8, -1, -12, 0, ink)
  p.line(8, -1, 12, 0, ink)
  p.rect(-9, -2, 18, 2, ink)
  p.rect(-9, -1, 18, 1, steel)
  p.line(-9, -1, -6, -2, gold)
  p.line(10, -1, 6, -2, gold)
  // 邮徽是一只衔信的金色鸟。
  p.oval(0, -6, 3, 3, ink)
  p.oval(0, -6, 2, 2, orange)
  p.star(0, -6, 1, paper)
  for (const a of [-1, 1]) {
    p.line(3 * a, -6, 7 * a, -7, gold)
    p.line(3 * a, -5, 5 * a, -5, orange)
    p.rect(8 * a, -6, 1, 1, paper)
  }
  c.restore()
}

/** @brief 站立衣装和手提邮袋。坐标原点位于鞋底。 */
export function tock(p: Pixel, blink: boolean, bob: number, open = false) {
  for (const a of [-1, 1]) {
    const x = a * 4
    p.rect(x - 2, -7, 5, 7, ink)
    p.rect(x - 1, -5, 3, 2, red)
    p.rect(x - 1, -2, 3, 1, steel)
    p.rect(x + a * 2, -2, 1, 2, ink)
  }
  const c = p.c
  c.save()
  c.translate(0, bob)
  facet(p, ink, [-7, -18], [7, -18], [11, -6], [5, -3], [-7, -3], [-11, -6])
  facet(p, navy, [-6, -18], [6, -18], [9, -6], [4, -4], [-6, -4], [-9, -6])
  p.line(-6, -15, -9, -7, steel)
  p.line(-9, -6, -3, -5, gold)
  p.line(9, -6, 3, -5, gold)
  p.rect(-2, -15, 3, 8, ink)
  p.rect(-1, -13, 1, 2, gold)
  p.rect(-1, -9, 1, 2, orange)
  p.line(6, -16, -5, -9, orange)
  p.rect(-10, -11, 10, 7, ink)
  p.rect(-9, -10, 8, 5, red)
  p.rect(-8, -9, 6, 2, orange)
  p.rect(-6, -8, 2, 2, gold)
  p.rect(7, -12, 5, 5, ink)
  p.rect(8, -11, 3, 3, paper)
  p.rect(-7, -18, 15, 4, red)
  p.rect(-5, -16, 9, 2, pink)
  facet(p, red, [6, -17], [15, -16 + bob], [13, -12], [7, -14])
  c.translate(0, -24)
  tockFace(p, blink, open)
  c.restore()
}

export function mailPortrait(c: Ink, id: string, time: number, speaking: boolean) {
  if (id !== 'paper' && id !== 'tock') return false
  c.save()
  const p = new Pixel(c),
    talk = speaking && Math.sin(time * 29) > -0.1,
    blink = time % 3.6 < 0.12
  if (id === 'paper') {
    c.scale(3, 3)
    gull(p, 0.48 + Math.round(Math.sin(time * 4) * 2) * 0.05, talk, blink)
  } else {
    c.translate(0, 15)
    c.scale(3.5, 3.5)
    tockFace(p, blink, talk, talk ? 1 : 0)
  }
  c.restore()
  return true
}
