/** @file 车票、打孔钳和活动的纸制检票员。 */
import type { Bullet } from '../../engine/index.ts'
import { Pixel } from '../../kit/art/pixel.ts'
type Canvas = CanvasRenderingContext2D
const ink = '#100b22',
  paper = '#fff8df',
  blue = '#42328b',
  shine = '#8778f4',
  mauve = '#debbee',
  gold = '#ffb43e',
  lemon = '#fff59b',
  rose = '#ff4770',
  wine = '#952753',
  turquoise = '#37eedb'

/** @brief 战斗与地图共用的帽徽、票根和夹钳。姿态原点在票面中心。 */
export interface TicketPose {
  hurt?: boolean
  speak?: boolean
  tired?: boolean
  friendly?: boolean
  stride?: number
}

function visor(p: Pixel, fold: boolean, second: boolean) {
  const light = second ? turquoise : gold
  p.oval(0, -13, 16, 7, ink)
  p.oval(0, -13, 15, 6, second ? '#155c73' : blue)
  p.oval(-1, -15, 12, 4, second ? '#1f8794' : shine)
  p.rect(-10, -17, 12, 1, mauve)
  p.rect(11, -15, 4, 4, ink)
  p.rect(-13, -12, 26, 7, ink)
  p.rect(-12, -12, 24, 2, light)
  p.rect(-11, -10, 21, 1, lemon)
  p.rect(-17, -8, 30, 2, ink)
  p.rect(-15, -6, 10, 1, ink)
  p.rect(-15, -8, 17, 1, shine)
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      p.rect(-3 + (s < 0 ? -7 + j : 3), -15 + j, 5 - j, 1, light)
    }
  p.oval(-3, -14, 4, 4, ink)
  p.oval(-3, -14, 3, 3, light)
  p.star(-3, -14, fold ? 1 : 2, lemon)
}

function hand(p: Pixel, x: number, y: number) {
  p.oval(x, y, 4, 4, ink)
  p.oval(x, y, 3, 3, mauve)
  p.oval(x - 1, y - 1, 2, 2, paper)
  p.rect(x - 1, y, 1, 2, shine)
}

function punch(p: Pixel, x: number, y: number, open: boolean) {
  const gap = open ? 4 : 1
  for (let i = 0; i < 7; i++) {
    p.rect(x + i, y - i, 5, 5, ink)
    p.rect(x + i + 1, y - i + 1, 3, 2, shine)
  }
  p.rect(x - 13, y - gap - 1, 16, 5, ink)
  p.rect(x - 14, y + gap, 16, 4, ink)
  p.rect(x - 12, y - gap, 15, 2, mauve)
  p.rect(x - 11, y - gap + 2, 3, 2, paper)
  p.rect(x - 13, y + gap + 1, 15, 1, shine)
  p.rect(x - 12, y + gap + 2, 13, 1, mauve)
  p.oval(x, y, 4, 4, ink)
  p.oval(x, y, 3, 3, gold)
  p.oval(x, y, 1, 1, lemon)
}

function eyes(p: Pixel, t: number, pose: TicketPose) {
  const blink = pose.tired || t % 3.42 < 0.14
  for (const dx of [-7, 2]) {
    if (pose.hurt) {
      p.line(dx, -3, dx + 4, 1, ink)
      p.line(dx, 1, dx + 4, -3, ink)
    } else if (blink) p.rect(dx, 1, 4, 1, ink)
    else if (pose.friendly) {
      p.line(dx, 0, dx + 2, -2, ink)
      p.line(dx + 2, -2, dx + 4, 0, ink)
    } else {
      p.rect(dx, -4, 3, 6, ink)
      p.rect(dx - 1, -2, 1, 3, ink)
      p.rect(dx, -3, 1, 2, paper)
      p.rect(dx, 1, 2, 1, blue)
      p.line(dx - 2, -5, dx, -4, ink)
    }
    p.rect(dx - 2, 3, 4, 1, '#ff8066')
  }
  if (pose.speak && Math.sin(25 * t) > 0.15) {
    p.oval(-2, 4, 2, 2, ink)
    p.rect(-3, 5, 3, 1, rose)
  } else if (pose.hurt || pose.tired) p.rect(-4, 5, 4, 1, ink)
  else {
    p.rect(-4, 4, 5, 1, ink)
    p.rect(0, 3, 1, 1, ink)
  }
}

export function drawSniplet(c: Canvas, t: number, pose: TicketPose = {}, second = false) {
  const p = new Pixel(c)
  const bob = pose.hurt ? 2 : Math.round(Math.sin(t * (pose.tired ? 2 : 5)))
  const flick = pose.hurt ? 4 : Math.round(2 * Math.sin(t * 6))
  const walk = pose.stride ?? -1
  const phase = walk < 0 ? 0 : Math.round(Math.sin(walk * 22))
  const swing = Math.round(Math.sin(t * 4))
  p.oval(0, 24, 17, 2, '#120d29')
  for (const s of [-1, 1]) {
    const dx = 6 * s + s * phase * 2,
      dy = 20 - Math.max(0, phase * s) * 3
    p.rect(dx - 2, 13, 5, dy - 10, ink)
    p.rect(dx - 1, 15, 2, dy - 14, blue)
    p.oval(dx - 1, dy, 5, 3, ink)
    p.oval(dx - 1, dy, 4, 2, wine)
    p.rect(dx - 4, dy - 1, 4, 1, rose)
    p.rect(dx - 5, dy + 2, 9, 1, gold)
  }
  c.save()
  c.translate(0, bob)
  // 卷曲的长票根在身后飘动
  for (let i = 0; i < 13; i++) {
    const x = 10 + i,
      y = 7 + Math.round(Math.sin(i * 0.38 + t * 4) * 2) - Math.max(0, i - 7)
    p.rect(x, y, 2, 9, ink)
    p.rect(x, y + 1, 1, 7, mauve)
    if (i % 3 === 1) p.rect(x, y + 3, 1, 4, blue)
  }
  p.rect(-12, -7, 25, 23, ink)
  p.rect(-11, -7, 23, 22, mauve)
  p.rect(-11, -7, 20, 18, paper)
  p.rect(-11, 8, 23, 7, second ? '#166080' : blue)
  p.rect(-11, 8, 23, 1, shine)
  for (let i = 0; i < 2; i++) p.rect(-3, 10 + i * 3, 2, 2, gold)
  for (const s of [-1, 1]) {
    p.rect(-2 + (s < 0 ? -5 : 1), 6, 5, 4, ink)
    p.rect(-2 + (s < 0 ? -4 : 1), 7, 4, 2, rose)
  }
  p.rect(-3, 7, 2, 2, lemon)
  for (let i = -5; i <= 5; i += 2) p.rect(9, i, 1, 1, blue)
  p.rect(11, -1, 2, 3, ink)
  eyes(p, t, pose)
  c.save()
  c.translate(pose.hurt ? 3 : 0, pose.hurt ? -4 : swing)
  visor(p, !!pose.tired, second)
  c.restore()
  const handY = pose.tired ? 14 : 6 + flick
  p.line(-9, 10, -15, handY, ink)
  p.line(10, 10, 15, 6 - flick, ink)
  punch(p, -15, handY, pose.speak || (!pose.tired && Math.sin(t * 5) > 0.45))
  hand(p, -13, handY + 3)
  hand(p, 14, 8 - flick)
  c.restore()
}

/** @brief 自定义弹体画笔。返回 false 让其它类型使用引擎默认图形。 */
export function railwayBullet(c: Canvas, b: Bullet) {
  if (b.kind !== 'ticket' && b.kind !== 'seal' && b.kind !== 'confetti') return false
  const p = new Pixel(c)
  c.save()
  c.translate(Math.round(b.x), Math.round(b.y))
  if (b.angle) c.rotate(b.angle)
  const warn = b.age < b.warning
  if (b.kind === 'ticket') {
    const main = b.rule === 'heal' ? '#55ff90' : b.durability ? '#3aabff' : paper
    if (warn) c.globalAlpha = 0.42
    p.rect(-13, -6, 26, 12, main)
    p.rect(-13, -2, 2, 4, ink)
    p.rect(11, -2, 2, 4, ink)
    for (let y = -5; y < 6; y += 3) p.rect(5, y, 1, 2, ink)
    p.rect(-9, -4, 10, 2, ink)
    p.rect(-9, 1, 7, 2, ink)
    if (b.rule === 'heal') {
      p.rect(-6, -4, 2, 8, ink)
      p.rect(-9, -1, 8, 2, ink)
    }
  } else if (b.kind === 'confetti') {
    p.rect(-5, -2, 10, 5, gold)
    p.rect(-4, -1, 7, 1, paper)
  } else {
    const r = b.radius
    if (warn) {
      const phase = b.age / b.warning
      c.globalAlpha = 0.3 + phase * 0.7
      c.strokeStyle = rose
      c.lineWidth = 2
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2)
        p.rect(0, r + 3 + (1 - phase) * 18, 2, 7, rose)
      }
      p.rect(-1, -8, 3, 9, rose)
      p.rect(-1, 4, 3, 3, rose)
    } else {
      p.oval(0, 0, r, r, paper)
      p.oval(0, 0, r - 2, r - 2, rose)
      p.oval(0, 0, r - 5, r - 5, wine)
      for (let i = -1; i < 2; i++) p.line(-8, 1 + i, -3, 6 + i, paper)
      for (let i = -1; i < 2; i++) p.line(-3, 6 + i, 9, -7 + i, paper)
    }
  }
  c.restore()
  return true
}
