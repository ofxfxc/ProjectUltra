import { Pixel, layer, random } from '../../kit/art/pixel.ts'
import { city, ink, indigo, purple, warm, white, rose } from './city.ts'

const width = 504
const wine = '#5c1845',
  velvet = '#ab284c',
  brass = '#bf653c',
  spruce = '#145160',
  patina = '#239281'
function windowFrame(p: Pixel, x: number) {
  // 车窗上的斜反光
  for (let i = 0; i < 76; i++) {
    p.rect(x + i, 33, 1, 56, '#5fe3ed24')
    for (let j = 0; j < 2; j++) {
      const y = 68 - i * 1.2 + j * 11
      if (y > 34 && y < 83) p.rect(x + i, y, 1, j === 0 ? 8 : 4, '#ffd9f03a')
    }
  }
  p.rect(x - 4, 24, 9, 77, ink)
  p.rect(x - 3, 26, 5, 74, spruce)
  p.rect(x + 1, 29, 1, 68, patina)
  for (let i = 0; i < 9; i++) {
    p.rect(x + 3 + i, 32, 1, 10 - i, ink)
    p.rect(x + 73 - i, 32, 1, 10 - i, ink)
  }
  p.rect(x + 4, 53, 69, 2, ink)
  p.rect(x + 4, 53, 69, 1, brass)
  for (let j = 0; j < 3; j++) {
    const y = 28 + j * 2
    for (let i = 0; i < 76; i++) {
      const h = Math.floor(8 * Math.sin((i * Math.PI) / 76))
      p.rect(x + i, y + h, 1, 2, j === 0 ? velvet : j === 2 ? brass : wine)
    }
  }
  for (let j = 0; j < 10; j++) {
    p.rect(x - 9, 60 + j * 6, 2, 4, warm)
    p.rect(x - 9, 61 + j * 6, 1, 2, white)
  }
}

function seats(p: Pixel, x: number) {
  p.rect(x + 4, 96, 69, 28, ink)
  p.rect(x + 6, 97, 65, 21, wine)
  for (let i = 0; i < 5; i++) {
    const dx = x + 7 + i * 13
    p.rect(dx, 98, 11, 12, velvet)
    p.rect(dx + 1, 98, 9, 2, rose)
    p.rect(dx + 4, 103, 3, 2, wine)
    p.rect(dx, 111, 11, 8, velvet)
    p.rect(dx, 111, 11, 2, '#fa6877')
    p.rect(dx + 1, 118, 9, 1, wine)
  }
  p.rect(x + 6, 120, 65, 1, brass)
  for (const dx of [x + 4, x + 70]) {
    p.rect(dx - 1, 104, 5, 19, ink)
    p.rect(dx, 105, 3, 16, purple)
    p.rect(dx, 105, 3, 4, brass)
    p.rect(dx, 105, 3, 1, white)
  }
}

function coachLayer(p: Pixel) {
  const rng = random(173)
  p.rect(0, 0, width, 32, ink)
  p.rect(0, 87, width, 41, spruce)
  p.rect(0, 85, width, 5, ink)
  p.rect(0, 86, width, 2, brass)
  p.rect(0, 89, width, 1, warm)
  for (let x = 0; x < width; x += 5) p.rect(x, 91, 2, 32, indigo)
  p.rect(0, 124, width, 92, ink)
  for (let i = 0; i < 20; i++) {
    const y = 126 + 4 * i
    for (let x = -(i % 2) * 24; x < width; x += 48) {
      p.rect(x, y, 47, 3, rng() > 0.4 ? indigo : '#312641')
      for (let j = 0; j < 4; j++) p.rect(x + 2 + rng() * 27, y + rng() * 2, 4 + rng() * 9, 1, '#5e3c5f')
    }
  }
  p.rect(0, 146, width, 43, ink)
  p.rect(0, 148, width, 39, wine)
  p.rect(0, 154, width, 28, '#45163b')
  for (const y of [150, 182]) {
    p.rect(0, y, width, 3, brass)
    for (let x = 0; x < width; x += 4) p.rect(x, y + 1, 2, 1, warm)
  }
  for (let x = 0; x < width; x += 24) {
    for (let j = -10; j <= 10; j++) {
      const dy = 10 - Math.abs(j)
      p.rect(x + j, 167 - dy, 1, 1, '#76294a')
      p.rect(x + j, 167 + dy, 1, 1, '#76294a')
    }
    p.star(x, 167, 3, wine)
    p.rect(x, 167, 1, 1, brass)
  }
  for (let x = -15; x < width; x += 76) {
    windowFrame(p, x)
    seats(p, x)
  }
  p.rect(0, 0, width, 22, ink)
  for (const y of [3, 7, 19, 23]) p.rect(0, y, width, 2, y === 19 ? brass : purple)
  for (let x = 0; x <= width; x += 38) {
    p.rect(x, 10, 1, 8, warm)
    p.rect(x + 1, 10, 2, 8, brass)
    p.rect(x + 4, 10, 32, 8, spruce)
    p.rect(x + 4, 10, 31, 2, patina)
    p.star(x + 20, 14, 3, brass)
    if (x % 76 === 0) continue
    p.rect(x - 2, 22, 4, 12, ink)
    p.rect(x, 22, 1, 12, warm)
    p.oval(x, 33, 12, 4, ink)
    p.oval(x, 35, 10, 4, brass)
    p.oval(x, 37, 9, 3, warm)
    p.oval(x, 38, 7, 2, white)
    p.glow(x, 37, 23, '#ffe076', 0.62)
    p.glow(x, 114, 20, '#ff9254', 0.3)
  }
  for (const x of [0, width - 14]) {
    p.rect(x, 0, 14, 128, ink)
    p.rect(x + 1, 1, 12, 124, indigo)
    p.rect(x + 2, 1, 2, 124, brass)
    p.rect(x + 9, 1, 1, 124, brass)
    p.star(x + 6, 61, 5, warm)
  }
  p.rect(0, 198, width, 18, ink)
  p.rect(0, 199, width, 2, brass)
  p.rect(0, 204, width, 8, spruce)
  for (let x = 8; x < width; x += 16) p.rect(x, 205, 2, 5, patina)
}

let layerCache: HTMLCanvasElement | undefined
/** @brief 车窗外的城市和靠背分层，冻结路线可令整列车停驶。 */
export function carriage(c: CanvasRenderingContext2D, offset: number, t: number, stopped: boolean) {
  city(c, offset, stopped ? 2 : t, true)
  layerCache ??= layer(coachLayer, width * 2)
  c.drawImage(layerCache, 0, 0)
  c.save()
  c.scale(2, 2)
  const p = new Pixel(c)
  for (let i = 0; i < 54; i++) {
    const x = (i * 103 + Math.sin(t + i) * 3) % width
    const y = 42 + ((i * 6.3 + t * 9) % 85)
    p.rect(x, y, 1, 1, i % 3 ? '#ffd865a1' : '#fffabc')
  }
  if (stopped) {
    p.rect(0, 0, width, 216, '#10398b36')
    for (let i = 0; i < 29; i++) p.rect((i * 67 + 8) % width, 39, 1, 6 + ((i * 5) % 17), '#befffad9')
  }
  c.restore()
}
