import { Pixel, random, layer } from '../../kit/art/pixel.ts'
import { city, ink, indigo, purple, lilac, warm, white, aqua, rose } from './city.ts'

type Canvas = CanvasRenderingContext2D
const length = 864

function canopy(p: Pixel, x: number) {
  // 机架、铆钉与遮雨檐
  p.rect(x - 6, 0, 13, 163, ink)
  p.rect(x - 4, 10, 8, 144, indigo)
  p.rect(x - 3, 10, 1, 144, purple)
  p.rect(x + 3, 10, 1, 144, lilac)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) p.line(x, 60 + i, x + side * 46, 14 + i, ink)
    p.line(x, 59, x + side * 46, 13, lilac)
    for (let i = 10; i < 46; i += 8) p.rect(x + side * i, 16, 2, 44 - i, ink)
  }
  for (const y of [18, 51, 87, 106, 111]) {
    p.rect(x - 8, y, 17, 6, ink)
    p.rect(x - 7, y, 15, 1, lilac)
    p.rect(x - 6, y + 1, 12, 2, purple)
    for (const dx of [-4, 4]) p.rect(x + dx, y + 2, 1, 1, white)
  }
  // 月台灯及格栅
  p.rect(x - 7, 64, 15, 18, ink)
  p.rect(x - 5, 65, 11, 15, warm)
  p.rect(x - 3, 65, 7, 14, white)
  for (let i = 0; i < 4; i++) p.rect(x - 5, 68 + i * 3, 11, 1, '#fb9050')
  p.glow(x, 72, 22, '#ff9557', 0.57)
  p.rect(x - 10, 99, 20, 3, rose)
  p.rect(x - 10, 102, 20, 3, ink)
}

function boarding(p: Pixel) {
  const rng = random(90041)
  for (let x = 0; x < length; x += 18) {
    p.rect(x, 92, 3, 22, ink)
    p.rect(x, 92, 1, 22, lilac)
    p.line(x, 99, x + 18, 109, indigo)
    p.line(x, 109, x + 18, 99, indigo)
  }
  for (const y of [93, 107]) {
    p.rect(0, y, length, 4, ink)
    p.rect(0, y, length, 1, lilac)
  }
  for (let x = 4; x < length + 12; x += 124) canopy(p, x)
  // 顶棚的电缆和悬挂灯
  for (let x = 0; x < length; x += 62) {
    for (let i = 0; i <= 62; i++) {
      const y = 22 + Math.sin((i * Math.PI) / 62) * 10
      p.rect(x + i, y, 1, 2, ink)
    }
    p.rect(x + 29, 6, 3, 30, ink)
    p.rect(x + 16, 32, 29, 5, ink)
    p.rect(x + 13, 36, 35, 6, ink)
    p.rect(x + 15, 38, 31, 3, aqua)
    p.rect(x + 16, 38, 29, 1, white)
    p.glow(x + 30, 37, 21, '#2a9aca', 0.44)
  }
  p.rect(0, 0, length, 18, ink)
  for (let x = 0; x < length; x += 16) {
    p.rect(x, 9, 12, 5, indigo)
    p.rect(x, 9, 13, 1, purple)
    p.rect(x, 17, 2, 6, ink)
  }
  // 地面的散射反光和盲道
  p.rect(0, 113, length, 103, ink)
  p.rect(0, 114, length, 2, lilac)
  for (let j = 0; j < 10; j++) {
    const y = 118 + j * 8
    for (let x = (-j % 2) * 12; x < length; x += 24) {
      const tile = rng() > 0.5 ? '#2e2954' : '#302855'
      p.rect(x, y, 23, 7, tile)
      p.rect(x + 1, y, 22, 1, '#4c4171')
      p.rect(x + 22, y + 2, 1, 5, indigo)
      for (let i = 0; i < 3; i++)
        p.rect(x + rng() * 17, y + 1 + rng() * 4, 2 + rng() * 4, 1, rng() > 0.55 ? purple : indigo)
    }
  }
  for (let x = 4; x <= length; x += 62) {
    const odd = x % 124 < 8
    const tint = odd ? '#fa966c' : '#40dbc8'
    p.glow(x, 116, 30, tint, 0.25)
    for (let k = 0; k < 36; k++) {
      const r = rng() ** 2
      const y = 118 + r * 72
      p.rect(
        x + (rng() - 0.5) * (6 + 28 * r) - 3,
        y,
        2 + rng() * (6 + r * 9),
        1,
        tint + (r < 0.3 ? '87' : '46'),
      )
    }
  }
  p.rect(0, 188, length, 6, '#843b41')
  p.rect(0, 188, length, 1, warm)
  for (let x = 0; x < length; x += 6) {
    p.rect(x, 189, 5, 4, '#fda552')
    p.rect(x + 1, 190, 1, 2, white)
    p.rect(x + 3, 190, 1, 2, white)
  }
  p.rect(0, 198, length, 7, indigo)
  p.rect(0, 198, length, 1, purple)
  for (let x = 0; x < length; x += 20) {
    p.rect(x, 201, 13, 2, ink)
    p.rect(x, 209, 12, 9, indigo)
    p.rect(x, 209, 12, 1, purple)
  }
  p.rect(0, 212, length, 3, purple)
  p.rect(0, 212, length, 1, lilac)
}

function crossing(p: Pixel, open: boolean, frost: boolean, t: number) {
  const x = 730
  const signal = frost ? '#7efaff' : open ? aqua : rose
  if (!open)
    for (let i = 0; i < 10; i++) {
      const y = 113 + i * 8
      p.rect(x - 5, y, 9, 8, ink)
      p.rect(x - 4, y, 7, 8, indigo)
      for (let j = 0; j < 6; j++) p.rect(x - 4 + j, y + 5 - j, 2, 3, warm)
      p.rect(x - 1, y + 4, 3, 1, rose)
    }
  for (const y of [112, 192]) {
    p.rect(x - 7, y - 19, 15, 20, ink)
    p.rect(x - 6, y - 17, 12, 15, purple)
    p.rect(x + 2, y - 17, 3, 15, indigo)
    p.rect(x - 6, y - 17, 1, 15, lilac)
    p.oval(x, y - 20, 9, 9, ink)
    p.oval(x, y - 20, 7, 7, purple)
    p.oval(x, y - 20, 6, 6, ink)
    p.oval(x, y - 20, 4, 4, signal)
    p.glow(x, y - 20, 13, signal, 0.4 + 0.2 * Math.sin(t * 6))
  }
}

let staticLayer: HTMLCanvasElement | undefined
/** @brief 远景车流独立卷动，遮雨檐与足下的倒影锁定在世界坐标。 */
export function platform(c: Canvas, offset: number, t: number, open: boolean, frost: boolean) {
  city(c, offset, t)
  staticLayer ??= layer(boarding, length * 2)
  c.drawImage(staticLayer, 0, 0)
  c.save()
  c.scale(2, 2)
  const p = new Pixel(c)
  crossing(p, open, frost, t)
  for (let i = 0; i < 48; i++) {
    const k = t * 2.3 + i * 3.916,
      phase = k % 1
    if (phase > 0.52) continue
    const x = i * 18 + ((Math.floor(k) * 19) % 17),
      y = 121 + ((i * 29) % 62)
    p.rect(x - phase * 9, y, 1 + phase * 18, 1, '#a1bce686')
    if (phase < 0.18) p.rect(x + 1, y - 2, 1, 1, '#e2cdff')
  }
  if (frost) {
    p.rect(0, 201, length, 15, '#60ddff52')
    for (let i = 0; i < 93; i++) p.star((i * 91) % length, 203 + ((i * 3) % 11), 1, '#acddff')
  }
  c.restore()
}
