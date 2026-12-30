/** @file 中继站与码头共享的可交互道具、邮差与头像。 */
import type { NPC, World } from '../../engine/index.ts'
import { Pixel, facet } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import { attendant } from './art.ts'
import { courier } from './courier.ts'
import { cassette } from './instruments.ts'
import {
  blue,
  brass,
  cream,
  cyan,
  gold,
  ink,
  mint,
  navy,
  pink,
  purple,
  red,
  rust,
  shell,
  white,
  cable,
} from './pose.ts'

/** @brief 标题与场景共享听筒和来电动作。 */
export function phone(p: Pixel, t: number, silent: boolean) {
  p.rect(-5, -20, 11, 20, ink)
  p.rect(-3, -20, 7, 18, navy)
  p.rect(-9, -3, 19, 3, ink)
  p.rect(-11, -41, 23, 29, ink)
  p.rect(-10, -40, 21, 27, rust)
  p.rect(-9, -39, 18, 23, red)
  p.rect(-8, -33, 17, 16, rust)
  p.rect(-9, -39, 18, 4, cream)
  p.rect(-6, -38, 12, 2, brass)
  p.rect(-6, -31, 12, 12, ink)
  p.oval(1, -25, 5, 5, gold)
  p.oval(1, -25, 3, 3, cream)
  p.oval(1, -25, 1, 1, rust)
  for (let i = 0; i < 8; i++)
    p.rect(1 + 4 * Math.sin((Math.PI * i) / 4), -25 + 4 * Math.cos((Math.PI * i) / 4), 1, 1, ink)
  p.rect(-4, -16, 8, 1, cream)
  const jump = !silent && t % 2 < 0.38 ? Math.floor(2 * Math.sin(t * 40)) : 0
  cable(p, -11, -21, 1, -12, 7, navy)
  p.rect(-12 + jump, -32, 5, 12, ink)
  p.rect(-11 + jump, -31, 2, 10, blue)
  for (const dy of [-34, -22]) {
    p.rect(-13 + jump, dy, 8, 5, ink)
    p.rect(-12 + jump, dy + 1, 6, 2, blue)
    p.rect(-12 + jump, dy + 1, 4, 1, shell)
  }
  if (!silent) {
    p.star(1, -45, Math.round(3 + Math.sin(t * 5)), cream)
    p.glow(0, -42, 17, '#ff8b5a', 0.38)
  }
}

/** @brief 值班记录的已读与未读造型。 */
export function logbook(p: Pixel, t: number, read: boolean) {
  p.rect(-12, -25, 23, 25, ink)
  p.rect(-10, -20, 19, 18, navy)
  p.rect(-9, -20, 17, 15, blue)
  p.rect(-8, -15, 15, 1, ink)
  p.rect(-8, -10, 15, 1, ink)
  for (const i of [-14, -9]) p.rect(-3, i, 6, 2, brass)
  p.rect(-15, -27, 30, 9, ink)
  p.rect(-14, -26, 28, 6, rust)
  p.rect(-15, -21, 30, 1, gold)
  for (const s of [-1, 1]) {
    const x = s * 6 - 5
    p.rect(x - 1, -31, 12, 10, brass)
    p.rect(x, -32, 10, 9, cream)
    p.rect(x + 1, -31, 8, 7, white)
    for (let i = 0; i < 3; i++) p.rect(x + 2, -30 + i * 2, 4 + (i % 2) * 2, 1, rust)
  }
  p.rect(3, -29, 2, 8, red)
  if (!read) p.star(-7, -35, 2 + Math.round(Math.sin(t * 4)), gold)
}

/** @brief 值班时绘制两名接线员和灯阵，交班后保留空台。 */
export function switchboard(p: Pixel, t: number, done: boolean) {
  const c = p.c
  p.rect(-29, -37, 59, 38, ink)
  p.rect(-28, -36, 57, 35, blue)
  p.rect(-26, -34, 53, 33, navy)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 10; i++) {
      p.rect(i * 5 - 24, j * 7 - 30, 4, 4, ink)
      p.rect(
        i * 5 - 23,
        j * 7 - 29,
        2,
        2,
        done ? purple : (i + j + Math.floor(t * 4)) % 4 === 0 ? gold : cyan,
      )
    }
  p.rect(-31, -32, 62, 6, ink)
  p.rect(-30, -31, 60, 3, rust)
  p.rect(-30, -31, 60, 1, cream)
  if (!done) {
    attendant(c, 0, -14, -43, t, 0.52)
    attendant(c, 1, 14, -44, t + 0.53, 0.51)
  }
  for (let n = 0; n < 5; n++) {
    const dx = -20 + 10 * n
    cable(p, dx, -22, dx + 6, -10, n % 2 ? 5 : 7, n % 2 ? red : blue)
    p.rect(dx - 1, -24, 3, 3, gold)
    p.rect(dx + 5, -12, 3, 3, mint)
  }
  p.rect(-30, -8, 61, 8, ink)
  p.rect(-28, -7, 57, 5, blue)
  for (let j = -5; j <= 5; j++) p.rect(5 * j, -6, 2, 3, navy)
  if (!done) p.glow(0, -26, 27, '#2a8cff', 0.2)
}

function envelope(p: Pixel) {
  p.rect(-10, -14, 21, 14, ink)
  p.rect(-9, -13, 19, 11, cream)
  p.line(-9, -13, 0, -6, blue)
  p.line(0, -6, 9, -13, blue)
  p.oval(0, -6, 2, 2, red)
}

function keepsake(p: Pixel, data: unknown, t: number) {
  p.c.save()
  p.c.translate(0, -10 + Math.round(2 * Math.sin(t * 4)))
  if (data === 'ice') {
    facet(p, white, [-10, -1], [-3, -15], [4, -13], [10, -3], [7, 7], [-6, 7])
    facet(p, cyan, [-9, -1], [-3, -13], [4, -12], [8, -3], [5, 6], [-5, 6])
    p.oval(0, -3, 4, 6, blue)
    p.line(-4, 2, 6, -3, mint)
  } else if (data === 'spring') {
    for (let i = 0; i < 60; i++) {
      const a = i * 0.2
      p.rect((Math.sin(a) * i) / 6, (Math.cos(a) * i) / 7 - 2, 2, 2, i % 4 ? gold : brass)
    }
    p.rect(6, 2, 4, 2, cream)
  } else {
    p.c.scale(0.32, 0.32)
    cassette(p, t, 0.7)
  }
  p.c.restore()
  p.star(6, -21, 2 + Math.round(Math.sin(t * 4)), white)
  p.glow(0, -9, 16, data === 'ice' ? '#75f4ff' : '#ffb637', 0.25)
}

/** @brief 按 y 排序的物件画笔，调用者替每个实例隔离 Canvas 状态。 */
export function stationProps(c: Ink, n: NPC, w: World, t: number) {
  c.translate(Math.round(n.x), Math.round(n.y))
  c.scale(2, 2)
  const p = new Pixel(c)
  const day = w.has('relay.final')
  p.oval(0, 0, n.id === 'exchange' ? 32 : 13, 3, '#09061bbf')
  if (n.id === 'hotline') phone(p, t, day)
  else if (n.id === 'ledger') logbook(p, t, w.has('relay.read'))
  else if (n.id === 'exchange') switchboard(p, t, w.has('relay.done'))
  else if (n.id === 'evidence') {
    if (day) envelope(p)
    else keepsake(p, n.data, t)
  } else if (n.id === 'letter') {
    envelope(p)
    p.star(5, -19, 2 + Math.round(Math.sin(5 * t)), cream)
  } else if (n.id === 'courier') {
    const agent = w.agent(n.id)
    if (agent?.dir === 'right') c.scale(-1, 1)
    const seen = w.has('relay.seen')
    courier(p, t, agent?.walk ?? -1, seen, day)
    if (!day && seen && w.nearby?.id !== n.id) {
      p.oval(0, -44, 5, 6, ink)
      p.rect(-1, -48, 3, 5, gold)
      p.rect(-1, -42, 3, 2, white)
    }
  }
}

export function operatorPortrait(c: Ink, id: string, t: number, speak: boolean) {
  c.imageSmoothingEnabled = false
  const p = new Pixel(c)
  if (id === 'courier') {
    c.scale(3, 3)
    c.translate(2, 29)
    courier(p, t, -1, true, false, speak)
  } else if (id === 'record') {
    c.scale(1.15, 1.15)
    cassette(p, t, 0.24, speak ? pink : gold)
  } else if (id === 'cloche' || id === 'reel') {
    attendant(c, id === 'reel' ? 1 : 0, 4, 15, t, 2.15, speak)
  } else return false
  return true
}
