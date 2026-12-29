/** @file 节拍长。分层像素木偶，手臂、指挥棒、眼睛和琴键衣摆分别采样动作。 */
import { SpriteCache } from '../player/cache.ts'
import { Pixel } from '../kit/art/pixel.ts'

const puppet = new SpriteCache(282, 246, 4)
const black = '#080719',
  shadow = '#232344',
  violet = '#624e9b',
  ice = '#c6d4ff',
  white = '#fffcf0',
  gold = '#ffcb57',
  brass = '#ac522c',
  pink = '#fd426c'

function hat(p: Pixel, y: number) {
  for (let j = 0; j < 15; j++) {
    const w = 11 - Math.floor(j / 5)
    p.rect(-w, y + j, 2 * w + 1, 1, black)
    p.rect(-w + 1, y + j, 2 * w - 1, 1, shadow)
    p.rect(-w + 2, y + j, 2, 1, violet)
    p.rect(w - 2, y + j, 2, 1, black)
  }
  p.oval(0, y, 11, 2, ice)
  p.oval(0, y, 10, 1, violet)
  p.rect(-9, y + 10, 19, 4, pink)
  p.rect(-2, y + 11, 11, 3, '#9e274c')
  p.star(6, y + 11, 3, gold)
  p.rect(-15, y + 15, 31, 3, black)
  p.rect(-16, y + 15, 33, 1, white)
  p.rect(-13, y + 16, 26, 1, ice)
  p.rect(-1, y + 17, 15, 1, violet)
}

function face(p: Pixel, t: number, hurt: boolean, mercy: number, speaking: boolean, tired: boolean) {
  const y = -11 + Math.round(Math.sin(4 * t))
  p.oval(0, y, 12, 11, black)
  p.oval(0, y, 11, 10, white)
  p.oval(0, y - 1, 10, 8, shadow)
  p.oval(0, y, 9, 8, black)
  for (const s of [-1, 1]) {
    const eye = mercy === 100 ? gold : white
    if (hurt) {
      p.line(6 * s, y - 3, 3 * s, y, eye)
      p.line(6 * s, y + 2, 3 * s, y, eye)
    } else if (tired) {
      p.line(3 * s, y + 1, 7 * s, y + 1, ice)
    } else if (t % 3.4 < 0.11 || mercy === 100) {
      p.line(s * 3, y + 1, s * 5, y - 1, eye)
      p.line(s * 5, y - 1, s * 7, y + 1, eye)
    } else {
      p.oval(s * 5, y - 1, 2, 3, eye)
      p.rect(s * 5 - 1, y - 2, 2, 4, black)
      p.rect(s * 5 - 2, y - 3, 1, 1, white)
    }
    p.rect(s * 7 - 1, y + 3, 3, 1, pink)
  }
  if (hurt || (speaking && Math.sin(t * 18) > 0)) p.oval(0, y + 5, hurt ? 2 : 3, hurt ? 3 : 2, pink)
  else {
    p.line(-4, y + 4, 3, y + 4, gold)
    p.line(-3, y + 5, 1, y + 6, brass)
    p.line(1, y + 6, 4, y + 3, gold)
  }
  hat(p, y - 23 - (hurt ? 4 : 0))
}

function arm(p: Pixel, side: number, t: number, hurt: boolean) {
  const wave = Math.sin(t * 6 + side * 1.6)
  const x = side * (25 + Math.round(Math.cos(t * 3 + side) * 3))
  const y = Math.round(1 + wave * 7 + (hurt ? 8 : 0))
  const elbow = side * 20
  for (let i = -2; i <= 2; i++) {
    const color = i === -2 ? white : i === -1 ? ice : i === 0 ? violet : black
    p.line(side * 9, 5 + i, elbow, 13 + i, color)
    p.line(elbow, 13 + i, x, y + i, color)
  }
  p.oval(elbow, 13, 3, 3, black)
  p.oval(elbow, 13, 2, 2, gold)
  p.rect(elbow - 1, 12, 2, 2, brass)
  if (side === -1) {
    const off = Math.round(7 * Math.cos(t * 6))
    p.line(x + 3, y + 6, x - 9 + off, y - 17, shadow)
    p.line(x + 2, y + 5, x - 10 + off, y - 17, white)
    p.star(x - 10 + off, y - 17, 3, pink)
  } else {
    for (let i = 0; i < 3; i++) p.oval(x + i * 3 - 2, y - 5 + i, 1, 4, i === 0 ? white : ice)
  }
  p.oval(x, y, 5, 5, black)
  p.oval(x, y, 4, 4, ice)
  p.oval(x - 1, y - 1, 3, 3, white)
  p.oval(x - side * 3, y - 2, 2, 2, ice)
  p.rect(x - 3, y + 4, 7, 2, gold)
}

/** @brief 在战斗坐标中心绘制节拍长，颜色随可饶恕状态和受击动作变化。 */
export function drawMaestro(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  mercy: number,
  hurt = false,
  speaking = false,
  tired = false,
) {
  c.save()
  const beat = Math.floor(t * 12) / 12
  c.translate(Math.round(x), Math.round(y + 7 + Math.sin(beat * 3) * 4))
  // 保留每秒十二拍的精确分数缩放。同一拍复用姿势，开口与受击仍可立即换帧。
  const key = [beat, mercy === 100, hurt, speaking, tired].join('/')
  puppet.draw(c, key, -144, -130, (c) => {
    c.translate(144, 130)
    c.scale(2.6, 2.6)
    const p = new Pixel(c)
    for (let j = 0; j < 22; j++) {
      const w = 9 + Math.round(j * j * 0.023)
      p.rect(-w, 2 + j, w * 2 + 1, 1, black)
      p.rect(-w + 1, 2 + j, w * 2 - 1, 1, j % 6 === 0 ? violet : shadow)
      p.rect(-w + 1, 2 + j, 2, 1, violet)
      p.rect(w - 1, 2 + j, 1, 1, ice)
      if (j < 13) p.rect(-6 + (j >> 1), 2 + j, 13 - 2 * (j >> 1), 1, white)
      if (j % 4 === 1 && j < 13) p.rect(-1, 2 + j, 2, 2, brass)
    }
    for (let i = -4; i <= 4; i++) {
      const y = 20 + Math.round(Math.sin(beat * 6 + i * 0.67) * 2)
      p.rect(i * 4 - 2, y - 1, 4, 10, black)
      p.rect(i * 4 - 1, y, 3, 7, white)
      p.rect(i * 4 - 1, y + 6, 3, 2, ice)
      if (i % 3) p.rect(i * 4 + 1, y, 2, 4, black)
    }
    for (const s of [-1, 1]) arm(p, s, beat, hurt)
    face(p, beat, hurt, mercy, speaking, tired)
    for (const s of [-1, 1]) {
      for (let j = 1; j <= 8; j++) {
        const d = Math.floor(j * 0.62)
        p.rect(j * s, 3 - d, 1, 2 * d + 1, j === 8 ? black : j === 7 ? gold : pink)
        if (j > 3) p.rect(j * s, 4, 1, d - 1, '#af2848')
      }
    }
    p.oval(0, 3, 2, 2, gold)
    p.star(-1, 2, 1, white)
  })
  c.restore()
}
