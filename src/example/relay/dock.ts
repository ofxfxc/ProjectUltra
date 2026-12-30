/** @file 横断海湾的高架中继站。远景透过钢梁可见，脚下灯影跟随潮色切换。 */
import { facet, layer, Pixel, random } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import { inlet, tide } from './inlet.ts'
import { tideClock } from './instruments.ts'
import { ink, navy, shell, cyan, gold, cream, rust } from './pose.ts'

const timber = '#241834',
  steel = '#393365',
  pipe = '#605486'
const cache = new Map<boolean, { sky: HTMLCanvasElement; bridge: HTMLCanvasElement }>()

function truss(p: Pixel, x: number, h: number) {
  const c = p.c
  c.save()
  c.translate(x, 0)
  p.rect(-6, 0, 13, h, ink)
  p.rect(-4, 0, 8, h, navy)
  p.rect(-5, 0, 1, h, pipe)
  p.rect(3, 0, 1, h, steel)
  for (let i = 0; i < h - 8; i += 11) {
    p.line(-3, i, 2, i + 9, ink)
    p.line(2, i, -3, i + 9, ink)
    p.line(-3, i + 1, 2, i + 10, steel)
  }
  for (const i of [29, 89, h - 12]) {
    p.rect(-8, i, 17, 8, ink)
    p.rect(-7, i + 1, 14, 5, steel)
    p.rect(-6, i + 1, 12, 1, pipe)
    p.rect(-5, i + 3, 2, 1, navy)
    p.rect(4, i + 3, 2, 1, navy)
  }
  c.restore()
}

function fence(p: Pixel) {
  for (let x = -7; x <= 390; x += 29) {
    p.rect(x, 115, 4, 23, ink)
    p.rect(x + 1, 115, 1, 23, steel)
    p.rect(x - 1, 114, 6, 2, ink)
    p.rect(x, 114, 4, 1, pipe)
    if (x < 360)
      for (let i = 0; i < 29; i++) p.rect(x + i, 123 + Math.sin((i * Math.PI) / 29) * 3, 1, 2, ink)
  }
  p.rect(0, 118, 384, 3, ink)
  p.rect(0, 118, 384, 1, pipe)
  p.rect(0, 136, 384, 3, ink)
  p.rect(0, 136, 384, 1, steel)
}

function lamp(p: Pixel, x: number, y: number, day: boolean) {
  p.rect(x - 1, 0, 2, y, ink)
  p.rect(x - 4, y, 9, 13, ink)
  p.rect(x - 3, y + 2, 7, 9, day ? rust : gold)
  p.rect(x - 2, y + 3, 5, 7, day ? pipe : cream)
  p.rect(x - 6, y, 13, 2, ink)
  p.rect(x - 5, y + 11, 11, 2, ink)
  p.rect(x - 1, y + 13, 3, 2, ink)
  p.rect(x, y, 1, 12, navy)
  if (!day) {
    p.glow(x, y + 5, 32, '#ff843c', 0.68)
    p.glow(x, y + 6, 9, '#ffe179', 0.54)
    facet(p, '#ffb04f11', [x - 4, y + 13], [x + 4, y + 13], [x + 40, 143], [x - 40, 143])
  }
}

function highLine(p: Pixel, day: boolean) {
  for (let i = 0; i < 4; i++) {
    for (let x = 0; x < 384; x++) {
      const y = 9 + 4 * i + (16 + i * 3) * Math.sin(((x + i * 11 - 42) * Math.PI) / 185)
      p.rect(x, y, 1, (i % 2) + 1, ink)
      if (!i && x % 13 === 0) {
        p.rect(x - 1, y, 3, 3, ink)
        p.rect(x, y + 2, 1, 3, i === 0 ? gold : pipe)
      }
    }
  }
  for (const x of [12, 373]) truss(p, x, 139)
  for (const [x, y] of [
    [44, 47],
    [156, 53],
    [302, 36],
    [354, 60],
  ])
    lamp(p, x, y, day)
  for (let x = 0; x < 385; x += 22) {
    p.line(x, 1, x + 14, 12, ink)
    p.line(x + 21, 2, x + 8, 12, ink)
  }
  p.rect(0, 0, 384, 6, ink)
  p.rect(0, 11, 384, 3, ink)
  p.rect(0, 7, 384, 1, steel)
  // 两股交错的绝缘钢缆。
  for (const d of [-1, 1]) {
    const end = d === -1 ? 13 : 373
    for (let n = 0; n < 3; n++) {
      const start = 224 + 29 * d
      for (let i = 0; i < 230; i++) {
        const t = i / 229
        p.rect(
          start + (end - start) * t,
          34 + 27 * n - (29 + 26 * n) * t + (28 + 4 * n) * Math.sin(t * Math.PI),
          2,
          n === 0 ? 2 : 1,
          ink,
        )
      }
    }
  }
}

function motor(p: Pixel, day: boolean) {
  const c = p.c
  c.save()
  c.translate(224, 0)
  for (const s of [-1, 1]) {
    const x = s * 30
    truss(p, x, 139)
    p.rect(x - 3, 61, 7, 72, ink)
    p.rect(x - 2, 70, 4, 45, steel)
    p.rect(x - 1, 71, 1, 44, day ? gold : cyan)
    for (let i = 0; i < 4; i++) p.rect(x - 3, 88 + i * 6, 7, 3, navy)
    p.line(x, 76, s * 15, 96, pipe)
  }
  p.rect(-24, 58, 48, 81, ink)
  p.rect(-22, 56, 44, 81, navy)
  for (let i = -19; i < 22; i += 4) p.rect(i, 65, 2, 48, steel)
  p.rect(-38, 28, 76, 8, ink)
  p.rect(-36, 29, 72, 2, pipe)
  p.rect(-26, 78, 53, 6, ink)
  for (let i = -5; i <= 5; i++) {
    p.rect(i * 4 - 1, 80, 2, 2, i % 3 === 0 ? gold : cyan)
  }
  for (const x of [-36, 36]) {
    p.rect(x - 2, 20, 5, 10, ink)
    p.rect(x - 1, 20, 3, 6, gold)
    p.glow(x, 22, 11, '#ff4452', 0.52)
  }
  tideClock(p, 0, 47, day ? 198 : 197, day, !day)
  c.restore()
}

function deck(p: Pixel, day: boolean) {
  const r = random(187)
  p.rect(0, 139, 384, 77, ink)
  const g = p.c.createLinearGradient(0, 139, 0, 201)
  g.addColorStop(0, day ? '#653e59' : '#28234b')
  g.addColorStop(0.6, day ? '#593754' : '#232544')
  g.addColorStop(1, day ? '#432540' : '#19182f')
  p.rect(0, 139, 384, 60, g)
  for (let row = 0; row < 8; row++) {
    const y = 140 + row * 7
    p.rect(0, y, 384, 1, '#120e25ab')
    p.rect(0, y + 1, 384, 1, '#6a7db52e')
    for (let x = (row % 3) * 27; x < 384; x += 87) {
      p.rect(x, y, 1, 7, ink)
      p.rect(x - 2, y + 3, 1, 1, pipe)
      p.rect(x + 2, y + 3, 1, 1, pipe)
      for (let j = 0; j < 5; j++)
        p.rect(x + r() * 76, y + 1 + r() * 5, 3 + r() * 9, 1, j % 3 ? '#18183550' : '#888fd333')
    }
  }
  for (const x of [44, 110, 152, 224, 302, 354]) {
    const color = x === 224 && !day ? '#40ebe5' : day ? '#fea365' : '#ff9962'
    for (let i = 0; i < 73; i++) {
      const y = r() * 51,
        d = 1 - y / 60
      p.rect(x + (r() - 0.6) * d * 38, 141 + y, 2 + r() * 8, 1, color + (i % 4 ? '26' : '44'))
    }
  }
  // 前沿刻度与泊船桩，确保可走区域和水面色调不同。
  p.rect(0, 195, 384, 4, navy)
  p.rect(0, 195, 384, 1, pipe)
  for (let x = 0; x < 384; x += 14) {
    p.rect(x, 193, 7, 1, day ? '#b68066' : '#6c5a6e')
    p.rect(x + 4, 200, 8, 8, steel)
    p.rect(x + 4, 200, 8, 1, pipe)
    p.rect(x + 5, 201, 6, 6, timber)
  }
  for (const x of [16, 85, 223, 314, 370]) {
    p.oval(x, 195, 12, 3, ink)
    p.rect(x - 6, 187, 12, 10, ink)
    p.rect(x - 5, 187, 8, 8, steel)
    p.rect(x - 4, 188, 2, 6, pipe)
    p.oval(x, 186, 8, 3, ink)
    p.oval(x, 185, 7, 2, pipe)
    p.line(x - 5, 185, x + 2, 184, shell)
  }
  for (let x = 0; x < 384; x++) {
    const y = 202 + 8 * Math.sin(x / 17)
    p.rect(x, y, 1, 3, ink)
    p.rect(x, y, 1, 1, steel)
  }
}

function structure(p: Pixel, day: boolean) {
  fence(p)
  highLine(p, day)
  motor(p, day)
  deck(p, day)
}

/** @brief 值班结束后雨停、来电灯熄灭，留在场上的实体和位置保持原样。 */
export function drawExchange(c: Ink, t: number, day = false) {
  let frames = cache.get(day)
  if (!frames) {
    frames = { sky: layer((p) => inlet(p, day)), bridge: layer((p) => structure(p, day)) }
    cache.set(day, frames)
  }
  c.drawImage(frames.sky, 0, 0)
  c.save()
  c.scale(2, 2)
  const p = new Pixel(c)
  tide(p, t, day)
  c.restore()
  c.drawImage(frames.bridge, 0, 0)
  c.save()
  c.scale(2, 2)
  if (!day) {
    for (let i = 0; i < 28; i++) {
      const f = (t * 1.9 + i * 0.239) % 1,
        x = (43 + 137 * i + Math.floor(t * 1.9 + i * 0.239) * 17) % 384
      if (f > 0.7) continue
      const y = 144 + ((i * 31) % 45)
      p.rect(x - f * 5, y, 1 + f * 2, 1, '#99cdee8a')
      p.rect(x + f * 5, y, 1 + f * 2, 1, '#99cdee8a')
    }
    p.glow(224, 47, 37, '#45d0ff', 0.065 + 0.03 * Math.sin(3 * t))
    for (let i = 0; i < 52; i++) {
      const x = (i * 243 + 414 - ((t * 61) % 414)) % 414,
        y = (i * 79 + t * (163 + (i % 83))) % 193
      p.line(x, y, x - 2, y + 6, '#b6ebff49')
    }
  } else {
    for (let i = 0; i < 8; i++) p.star((i * 97 + 9 * t) % 400, 147 + ((31 * i) % 38), 1, '#ffd892')
  }
  c.restore()
}
