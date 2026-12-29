/** @file 月台和车窗共用的雨夜城市。远景渲染一次，卷轴与车厢按独立速度采样。 */
import { Pixel, random, layer } from '../../kit/art/pixel.ts'

export const ink = '#0b0920',
  indigo = '#242147',
  purple = '#453e75',
  lilac = '#8071b2',
  warm = '#ffd17d',
  white = '#fff7bc',
  aqua = '#66ffe1',
  rose = '#ff586e'

function landscape(p: Pixel) {
  const rng = random(271)
  const bands = ['#161440', '#282464', '#38338a', '#5b48aa', '#874eae', '#bd619b', '#fa8489', '#ffb967']
  bands.forEach((shade, i) => {
    const top = i * 13
    p.rect(0, top, 600, 14, shade)
    if (i === 0) return
    for (let j = 0; j < 48; j++) p.rect(rng() * 600, top - rng() * 4, rng() * 16 + 2, 1, shade)
  })
  for (let j = 0; j < 140; j++) p.rect(rng() * 600, rng() * 72, 1, 1, j % 3 ? '#ffd194' : '#fa94c5')
  // 窗帘后方有一轮被铁路线割开的粉色落日。
  p.oval(248, 65, 30, 30, '#ff99ad')
  p.oval(248, 65, 27, 27, '#ffcf9d')
  p.oval(246, 63, 24, 24, '#ffe4ae')
  for (let i = 0; i < 4; i++) p.rect(211, 66 + i * 6, 72, 1 + i * 0.7, bands[4 + i])
  p.glow(248, 61, 74, '#ff5a76', 0.43)
  for (let l = 0; l < 3; l++) {
    const shade = ['#794198', '#413274', '#221944'][l]
    const roof = ['#fb88ab', '#bb70b8', '#9766ac'][l]
    for (let x = -2; x < 600; ) {
      const w = 6 + Math.floor(rng() * 12),
        y = Math.floor(49 + l * 17 + rng() * 26)
      p.rect(x, y, w, 125 - y, shade)
      p.rect(x, y, w, 1, roof)
      p.rect(x + 1, y - 4, w - 4, 4, shade)
      if (rng() > 0.4) {
        const h = 6 + Math.round(rng() * 13)
        p.rect(x + 3, y - h, 1, h, shade)
        p.rect(x + 3, y - h, 1, 1, '#ffc3a7')
      }
      for (let col = 0; col < w - 3; col += 4)
        for (let row = y + 3; row < 110; row += 5) {
          if (rng() > 0.4) p.rect(x + col + 2, row, 2, 2, rng() > 0.78 ? warm : roof)
        }
      x += w
    }
  }
  for (let x = 0; x < 600; x += 23) {
    p.rect(x, 92, 4, 24, indigo)
    p.line(x, 96, x + 22, 105, ink)
    p.line(x, 105, x + 22, 96, ink)
  }
  p.rect(0, 89, 600, 6, ink)
  p.rect(0, 89, 600, 1, '#fac5b4')
  p.rect(0, 92, 600, 1, purple)
  for (let i = 0; i < 60; i++) p.rect(i * 10, 90, 1, 1, rose)
}

function electric(p: Pixel) {
  for (let i = 0; i < 5; i++) {
    const x = i * 49,
      y = 4
    p.rect(x + 1, y, 47, 13, ink)
    p.rect(x + 3, y - 2, 42, 2, ink)
    p.rect(x, y + 6, 49, 7, purple)
    p.rect(x + 1, y + 12, 47, 2, ink)
    p.rect(x + 1, y + 9, 47, 2, rose)
    for (let k = 0; k < 7; k++) {
      p.rect(x + k * 6 + 3, y + 2, 5, 5, k % 4 === 1 ? warm : white)
      if ((k + i) % 3 === 0) p.rect(x + k * 6 + 5, y + 4, 2, 3, purple)
    }
    if (i === 0) {
      p.star(x + 1, 13, 3, white)
      p.glow(x - 2, 12, 10, '#ff8e42', 0.7)
    }
  }
}
let skyline: HTMLCanvasElement | undefined
let express: HTMLCanvasElement | undefined

/** @brief 调用时使用正常的 768 × 432 画布坐标，offset 表示相机的水平位移。 */
export function city(c: CanvasRenderingContext2D, offset: number, t: number, inCar = false) {
  skyline ??= layer(landscape, 1200, 250)
  express ??= layer(electric, 506, 44)
  const scroll = Math.round(offset * 0.3 + (inCar ? t * 36 : 0)) % 1200
  c.save()
  c.translate(offset, 0)
  c.drawImage(skyline, -scroll, 0)
  if (scroll > 432) c.drawImage(skyline, 1200 - scroll, 0)
  const x = Math.round(780 - ((t * 157 + offset * 0.38 + 206) % 1510))
  c.drawImage(express, x, 140)
  c.scale(2, 2)
  const p = new Pixel(c)
  for (let i = 0; i < 90; i++) {
    const start = (t * 92 + i * 17.34) % 111
    const x = (i * 103 - start * 0.36 + 500 - offset * 0.17) % 398
    p.line(x, start, x - 1, start + 3, i % 4 ? '#c8bfff73' : '#ffe5f783')
  }
  c.restore()
}
