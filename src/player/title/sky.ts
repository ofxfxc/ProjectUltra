/** @file 开场默认底图。坐标和局部时钟决定每颗星与水波，不消耗剧情随机流。 */
import type { Ink } from '../paint.ts'
import type { TitleView } from './layout.ts'

const sky = [
  '#080619',
  '#100c29',
  '#191039',
  '#25164b',
  '#33205d',
  '#462c72',
  '#653c89',
  '#8a4a8a',
  '#be6483',
  '#f49080',
  '#ffc383',
]
const night = '#09071a'
const hash = (i: number) => ((i * 117 + 19) * (i * 359 + 5)) % 733
function disk(c: Ink, x: number, y: number, r: number, ink: string) {
  c.fillStyle = ink
  for (let j = -r; j <= r; j++) {
    const w = Math.round(Math.sqrt(r * r - j * j))
    c.fillRect(x - w, y + j, w * 2 + 1, 1)
  }
}
function spire(c: Ink, x: number, y: number, h: number, w: number, base: string, lit: boolean) {
  c.fillStyle = base
  c.fillRect(x - w, y - h, w * 2 + 1, h)
  for (let i = 0; i < w; i++) c.fillRect(x - w + i, y - h - 2 * (i + 1), 2 * (w - i) + 1, 2)
  c.fillRect(x, y - h - w * 2 - 5, 1, 5)
  if (lit)
    for (let j = 0; j < h - 6; j += 6) {
      c.fillStyle = j % 12 === 0 ? '#ffd882' : '#b97696'
      c.fillRect(x - 1, y - h + 3 + j, 2, 3)
    }
}

/** @brief 两倍像素绘制的远塔、月轮与倒影。右栏布局将风景整体镜像。 */
export function titleSky(v: TitleView) {
  const { c, time: t } = v
  c.save()
  try {
    c.scale(2, 2)
    if (v.layout.style.side === 'right') {
      c.translate(384, 0)
      c.scale(-1, 1)
    }
    c.fillStyle = sky[0]
    c.fillRect(0, 0, 384, 216)
    for (let i = 1; i < sky.length; i++) {
      const top = Math.round(147 * (1 - Math.pow(1 - i / sky.length, 1.43)))
      c.fillStyle = sky[i]
      c.fillRect(0, top, 384, 148 - top)
      for (let j = i % 3; j < 384; j += 4) c.fillRect(j, top - 1, 1, 1)
    }
    for (let i = 1; i < 152; i++) {
      const x = hash(i) % 384,
        y = hash(i + 75) % 103
      const pulse = Math.sin(t * 1.7 + i)
      c.fillStyle = pulse < -0.35 ? '#5c5185' : pulse > 0.72 ? '#f4cca9' : '#b89cd4'
      c.fillRect(x, y, 1, 1)
      if (i % 17 === 0 && pulse > 0.1) {
        c.fillRect(x - 1, y, 3, 1)
        c.fillRect(x, y - 2, 1, 5)
      }
    }
    const moon = 288
    disk(c, moon, 71, 42, '#574378')
    disk(c, moon, 71, 39, '#9273a5')
    disk(c, moon, 71, 37, '#fff5c3')
    disk(c, moon + 8, 65, 34, '#281b4c')
    disk(c, moon + 9, 63, 32, '#171337')
    for (let i = 0; i < 33; i++) {
      const x = moon - 18 + (hash(i) % 51),
        y = 40 + (hash(i + 14) % 54)
      if (Math.hypot(x - moon - 9, y - 63) < 30) {
        c.fillStyle = i % 5 ? '#7268aa' : '#ffd97c'
        c.fillRect(x, y, 1, 1)
      }
    }
    for (let i = 0; i < 22; i++) {
      const x = ((hash(i) + Math.floor(t * ((i % 4) + 1))) % 500) - 105,
        y = 80 + (hash(i + 28) % 56)
      const w = (hash(i + 9) % 58) + 14
      c.fillStyle = i % 2 ? '#60426f' : '#ab6784'
      c.fillRect(x, y, w, 1)
      c.fillRect(x + 8, y - 1, Math.floor(w * 0.62), 1)
    }
    for (let i = 0; i < 55; i++)
      spire(c, i * 8, 148, 6 + (hash(i + 20) % 22), 3 + (i % 3), '#572e5e', false)
    c.fillStyle = '#25193c'
    c.fillRect(0, 145, 384, 71)
    for (let j = 0; j < 80; j++) {
      c.fillStyle = ['#534071', '#8d5790', '#e59389'][j % 3]
      const y = 146 + (hash(j + 3) % 43)
      const span = 14 + (y - 146) * 2
      const x = moon + Math.round(Math.sin(j * 6.77 + t * 1.7) * span)
      c.fillRect(x, y, (hash(j + 47) % 20) + 3, 1)
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 22; i++) {
        const x = moon + s * (36 + i * 6),
          h = hash(i + (s + 2) * 30) % 28
        spire(c, x, 154, h + 6, 4, '#2f1d46', i % 3 === 0)
      }
    }
    for (let i = 0; i < 25; i++) {
      const x = moon - 24 + i * 2,
        h = Math.round(158 - i * 0.2 - Math.cos(i * 0.36))
      c.fillStyle = night
      c.fillRect(x, h, 2, 7 + Math.round(3 * Math.sin(i)))
    }
    for (let i = 0; i < 64; i++) {
      const w = 41 - i * 0.7
      if (w < 0) break
      const x = moon - Math.round(w * 0.5)
      c.fillStyle = i % 4 === 0 ? '#9372a1' : '#312440'
      c.fillRect(x, 216 - i, Math.round(w) + 1, 1)
    }
    spire(c, moon, 156, 37, 11, night, false)
    c.fillStyle = '#db8491'
    c.fillRect(moon - 11, 119, 22, 1)
    c.fillStyle = '#ffdfa6'
    c.fillRect(moon - 1, 100, 2, 4)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i === 0 ? '#744268' : i === 1 ? '#dc7d77' : '#fff2bf'
      c.fillRect(moon - 6 + i, 135 - i, 13 - i * 2, 21 + i)
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = moon + s * (31 + i * 13)
        spire(c, x, 174 + i * 3, 22 + (hash(i + 17) % 74), 7 + (i % 4), night, i % 3 === 1)
        c.fillStyle = night
        c.fillRect(x - 14, 166 + i, 30, 70)
      }
    c.fillStyle = '#070512'
    c.fillRect(0, 201, 384, 15)
    for (let i = 0; i < 80; i++) {
      const x = hash(i) % 384,
        y = 151 + Math.floor((hash(i + 15) + t * 3) % 60)
      c.fillStyle = i % 3 ? '#8b729c' : '#f8bb7a'
      c.fillRect(x, y, 1, 1)
    }
  } finally {
    c.restore()
  }
}
