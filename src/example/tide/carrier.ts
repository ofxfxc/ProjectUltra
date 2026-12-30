/** @file 零点的制服、盘链、袖口和回邮信封。四肢和衣摆的像素随出手阶段变化。 */
import { facet, Pixel } from '../../kit/art/pixel.ts'
import {
  sky,
  ink,
  gold,
  red,
  pink,
  mint,
  orange,
  paper,
  plum,
  steel,
  navy,
  white,
  tockFace,
} from './figures.ts'

export interface DeliveryPose {
  beat: number
  hand: number
  flying: number
  arm: number
  fall: boolean
  angry: boolean
  blink: boolean
  talk: boolean
  friendly: boolean
  tired: boolean
}

const dark = '#192044',
  blue = '#4871a4',
  gloss = '#b6eff3',
  wine = '#852448'
function watch(p: Pixel, x: number, y: number, m: DeliveryPose) {
  const c = p.c
  c.save()
  c.translate(x, y)
  p.oval(0, -10, 3, 3, ink)
  p.oval(0, -10, 2, 2, gold)
  p.oval(0, -10, 1, 1, navy)
  p.oval(1, 1, 11, 11, ink)
  p.oval(1, 2, 10, 10, plum)
  p.oval(0, 0, 10, 10, orange)
  p.oval(0, 0, 9, 9, gold)
  p.oval(0, 0, 8, 8, navy)
  p.oval(0, 0, 7, 7, ink)
  p.line(-8, -4, -5, -7, paper)
  p.line(6, 6, 8, 3, paper)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    p.rect(7 * Math.cos(a), 7 * Math.sin(a), 1, 1, j % 3 === 0 ? paper : steel)
  }
  const q = ((m.angry ? -1 : 1) * m.hand * Math.PI) / 6
  p.line(0, 0, -3, 3, pink)
  p.line(0, 0, Math.sin(q) * 5, -Math.cos(q) * 5, m.friendly ? gold : mint)
  p.oval(0, 0, 1, 1, orange)
  p.rect(0, 0, 1, 1, white)
  if (m.hand % 4 === 1) p.star(-6, -7, 2, white)
  c.restore()
}

export function envelope(p: Pixel, x: number, y: number) {
  p.rect(x - 7, y - 5, 15, 11, ink)
  p.rect(x - 6, y - 4, 13, 9, paper)
  p.line(x - 6, y + 4, x, y - 1, orange)
  p.line(x + 6, y + 4, x, y - 1, orange)
  facet(p, white, [x - 6, y - 4], [x + 6, y - 4], [x, y + 1])
  p.line(x - 6, y - 4, x, y, plum)
  p.line(x + 6, y - 4, x, y, plum)
  p.oval(x, y + 1, 2, 2, red)
  p.rect(x - 1, y, 2, 1, pink)
  p.rect(x, y + 1, 1, 1, paper)
}

function sleeve(p: Pixel, x: number, y: number, dx: number, dy: number) {
  const c = p.c
  c.save()
  c.translate(x, y)
  for (const [w, color] of [
    [5, ink],
    [4, navy],
    [3, blue],
  ] as const) {
    for (let j = 0; j <= 7; j++) p.oval((dx * j) / 7, (dy * j) / 7, w, w, color)
  }
  p.line(0, -3, dx, dy - 3, sky)
  c.translate(dx, dy)
  p.oval(0, 0, 4, 5, ink)
  p.oval(0, 0, 3, 4, gold)
  p.oval(0, -1, 3, 2, orange)
  p.oval(-2, 0, 3, 3, plum)
  p.oval(-3, -1, 3, 2, paper)
  p.rect(-6, 0, 2, 1, orange)
  p.rect(-3, -3, 2, 2, white)
  c.restore()
}

function boots(p: Pixel, step: number) {
  for (const side of [-1, 1]) {
    const x = side * (7 + step)
    p.rect(x - 3, 15, 7, 16, ink)
    p.rect(x - 2, 21, 5, 7, navy)
    p.rect(x - 2, 23, 4, 2, red)
    p.rect(x - 2, 23, 4, 1, gold)
    p.oval(x - 2, 29, 6, 3, ink)
    p.oval(x - 2, 28, 5, 2, steel)
    p.rect(x - 6, 27, 5, 1, sky)
    p.rect(x - 5, 31, 8, 1, plum)
    p.rect(x + 1, 27, 2, 2, orange)
  }
}

/** @brief 披风的空隙始终给信封留出内轮廓。钟表摆动和说话使用不同采样频率。 */
export function carrier(p: Pixel, m: DeliveryPose) {
  const c = p.c
  const reach = m.arm
  const side = m.fall ? 3 : m.tired ? 2 : -reach
  const flap = m.flying + reach
  const drop = (m.tired ? 3 : 0) + (m.fall ? 2 : 0)
  const bob = m.beat + drop
  p.oval(0, 32, 22, 2, ink)
  boots(p, Math.min(2, Math.abs(reach)))
  c.save()
  c.translate(side, bob)
  // 开叉大衣的后摆
  facet(p, ink, [1, 2], [14, 1], [25, 12 + flap], [31, 13 + flap], [28, 20 + flap], [15, 24], [6, 22])
  facet(p, navy, [5, 3], [14, 3], [25, 14 + flap], [29, 14 + flap], [26, 19 + flap], [17, 22], [7, 20])
  p.line(15, 21, 25, 19 + flap, orange)
  p.line(27, 17 + flap, 28, 15 + flap, gold)
  // 双尾围巾
  for (let k = 0; k < 2; k++) {
    const h = k ? -6 : 1
    const end = k ? 35 : 31
    const tip = h - 3 + flap * (k ? 1 : -1)
    facet(
      p,
      ink,
      [3, -8],
      [18, h - 5],
      [end, tip - 3],
      [end - 4, tip + 1],
      [end, tip + 4],
      [18, h + 4],
      [7, -2],
    )
    facet(
      p,
      k ? red : wine,
      [5, -7],
      [18, h - 4],
      [end - 3, tip - 2],
      [end - 6, tip + 1],
      [end - 3, tip + 3],
      [18, h + 3],
      [7, -2],
    )
    p.line(16, h - 4, end - 4, tip - 2, k ? pink : red)
    p.line(end - 10, tip, end - 9, tip + 3, k ? gold : orange)
  }
  // 链条绕过邮包，随蓄力收拢。
  const tx = 19 - m.beat,
    ty = 13 - reach * 3
  for (let j = 0; j <= 14; j++) {
    const k = j / 14
    const x = 8 + (tx - 8) * k + 7 * Math.sin(k * Math.PI)
    const y = -5 + (ty - 5) * k - 8 * Math.sin(k * Math.PI)
    p.oval(x, y, 1, 2, ink)
    p.rect(x, y - 1, 1, 2, j % 2 ? gold : orange)
  }
  sleeve(p, 7, -1, 10, -4 - reach * 2)
  watch(p, tx, ty, m)
  // 制服、领角、金丝包边和肩章。
  facet(
    p,
    ink,
    [-11, -5],
    [10, -6],
    [14, 7],
    [12, 12],
    [16, 20],
    [5, 24],
    [-2, 20],
    [-9, 24],
    [-17, 18],
    [-13, 7],
  )
  facet(
    p,
    navy,
    [-10, -4],
    [9, -4],
    [13, 7],
    [10, 12],
    [14, 19],
    [6, 22],
    [-2, 18],
    [-9, 22],
    [-15, 17],
    [-11, 7],
  )
  facet(p, blue, [-9, -2], [-2, 4], [-3, 16], [-9, 20], [-13, 16], [-9, 6])
  facet(p, steel, [1, 4], [8, 0], [9, 11], [12, 18], [6, 20], [1, 17])
  p.line(-2, 1, -2, 18, ink)
  p.line(-2, 19, -9, 22, gold)
  p.line(-9, 22, -14, 18, orange)
  p.line(0, 19, 5, 22, orange)
  p.line(6, 22, 13, 19, gold)
  facet(p, paper, [-7, -3], [5, -3], [-2, 5])
  facet(p, red, [-4, 0], [0, 0], [-2, 7])
  for (let k = 0; k < 3; k++)
    for (const sign of [-1, 1]) {
      p.rect(-3 + 4 * sign, 5 + k * 5, 3, 3, dark)
      p.rect(-3 + 4 * sign, 5 + k * 5, 2, 2, orange)
      p.rect(-3 + 4 * sign, 5 + k * 5, 2, 1, gold)
    }
  // 邮包背带斜穿前胸，袖口从包下伸出。
  for (let d = -1; d <= 2; d++) p.line(9 + d, -3, -9 + d, 13, d === 0 ? orange : d === 1 ? gold : ink)
  p.rect(-16, 10, 16, 10, ink)
  p.rect(-15, 11, 14, 8, wine)
  p.rect(-15, 11, 14, 5, red)
  p.rect(-13, 11, 12, 1, pink)
  p.rect(-10, 14, 4, 4, ink)
  p.rect(-9, 15, 2, 2, gold)
  p.rect(-9, 15, 1, 1, white)
  const dx = -7 - reach * 2,
    dy = 6 + drop - reach * 3
  sleeve(p, -9, 0, dx, dy)
  c.save()
  c.translate(dx - 13, dy - 5)
  if (m.fall) c.translate(-1, 4)
  envelope(p, 0, 0)
  if (reach >= 2) p.star(-9, -3, 3, mint)
  c.restore()
  p.oval(-1, -4, 12, 4, ink)
  p.oval(-1, -4, 11, 3, red)
  p.line(-10, -4, -1, -2, pink)
  p.line(-1, -2, 8, -5, orange)
  p.star(7, -3, 2, gold)
  c.translate(-2 - (m.angry ? 1 : 0), -13 + (m.tired ? 1 : 0))
  tockFace(p, m.fall || m.tired || m.blink, m.talk, m.fall ? 3 : m.arm > 0 ? -1 : 1)
  if (m.angry) {
    p.line(-5, -2, -1, 0, pink)
    p.line(4, -2, 0, 0, pink)
    p.rect(-4, 0, 2, 2, orange)
    p.rect(2, 0, 2, 2, orange)
  }
  if (m.friendly && !m.talk) {
    p.line(-2, 3, 0, 4, pink)
    p.line(0, 4, 2, 3, pink)
    p.star(12, -9, 2, white)
  }
  if (m.fall) p.rect(-5, 3, 1, 4, sky)
  if (m.tired) p.rect(5, 3, 1, 5, gloss)
  c.restore()
}
