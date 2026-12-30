/** @file 夜市物件。每两秒一轮，亮灯、探头和水面倒影由各自的姿势控制。 */
import type { Pixel } from '../art/pixel.ts'

const ink = '#100e2b'
const brass = '#e69948'
const gleam = '#fff4bf'

/** @brief 有提梁的纸灯。在风里轻晃，点亮后穗子底下会飘出细小火星。 */
export function lantern(p: Pixel, on: boolean, t: number) {
  const phase = t * Math.PI,
    x = Math.round(Math.sin(phase))
  const light = on ? '#ffcc47' : '#8196cc'
  p.oval(0, 0, 7, 1, '#0f0c2799')
  p.rect(-2, -21, 4, 22, ink)
  p.rect(-1, -20, 2, 19, '#762d45')
  p.rect(-1, -19, 1, 18, brass)
  p.rect(-4, -3, 8, 3, ink)
  p.rect(-3, -3, 6, 1, brass)
  p.rect(-5, -24, 10, 4, ink)
  p.rect(-4, -23, 8, 2, brass)
  p.rect(-2, -23, 4, 1, gleam)
  p.line(0, -22, x, -19, ink)
  p.oval(x, -14, 7, 7, ink)
  p.oval(x, -14, 6, 6, on ? '#f44432' : '#54356a')
  p.oval(x, -14, 5, 6, on ? '#ff7743' : '#91528b')
  p.oval(x - 1, -14, 3, 6, light)
  for (const y of [-18, -16, -12, -10]) p.rect(x - 5, y, 11, 1, on ? '#bf39447a' : '#37255272')
  for (const y of [-21, -9]) {
    p.rect(x - 4, y, 9, 3, ink)
    p.rect(x - 3, y + 1, 7, 1, brass)
  }
  p.rect(x - 1, -6, 2, 2, ink)
  p.rect(x, -5, 1, 1, gleam)
  p.line(x, -4, x * 2, -2, '#ff405a')
  p.line(x + 1, -4, x * 2 + 1, -1, '#ff9861')
  if (on) {
    p.glow(x, -13, 12, '#ff983a', 0.26 + 0.08 * Math.cos(phase * 3))
    p.star(x - 1, -14, 2, gleam)
    const age = (t * 1.5) % 1
    p.rect(x + 8 + Math.cos(age * 5), -4 - age * 8, 1, 1, age > 0.78 ? brass : gleam)
  } else p.rect(x - 2, -15, 2, 3, '#bddbea')
}

/** @brief 砌石圆井。水纹沿内圈往复，活动姿势在水面反射一颗星。 */
export function well(p: Pixel, on: boolean, t: number) {
  p.oval(0, 0, 14, 3, '#0b091e9a')
  p.oval(0, -3, 13, 5, ink)
  p.rect(-13, -11, 27, 9, ink)
  for (let y = 0; y < 2; y++) {
    const bottom = -7 + 4 * y
    for (let x = -12; x <= 12; x++) {
      const dy = Math.round(Math.pow(x / 12, 2) * 3)
      const line = (x + 12 + y * 3) % 6
      const tone = x < -7 ? '#7787be' : x < 6 ? '#536498' : '#353e70'
      p.rect(x, bottom - dy, 1, 4, line === 0 ? '#221c42' : tone)
      if (line > 0) p.rect(x, bottom - dy, 1, 1, '#9db6dc')
      p.rect(x, bottom - dy + 3, 1, 1, '#231e45')
    }
  }
  p.oval(0, -11, 14, 5, ink)
  p.oval(0, -12, 14, 5, ink)
  p.oval(0, -12, 13, 4, '#828cd2')
  p.oval(0, -13, 13, 4, '#c7dbff')
  for (const d of [-1, 1]) {
    p.line(d * 9, -16, d * 6, -13, '#626190')
    p.line(d * 8, -8, d * 5, -12, '#525382')
    p.rect(d * 12, -12, 2, 1, '#585b8a')
  }
  p.oval(0, -13, 10, 3, ink)
  p.oval(0, -12, 9, 2, '#112452')
  p.oval(0, -11, 8, 1, on ? '#3b9aa6' : '#2a538c')
  const dx = Math.round(2 * Math.sin(t * Math.PI))
  p.rect(-5 + dx, -11, 4, 1, '#73d9ef')
  p.rect(3 - dx, -12, 3, 1, '#6bb2e6')
  p.rect(-4, -9, 7, 1, '#f1f2fd')
  if (on) {
    p.glow(1, -12, 11, '#3ef7ff', 0.22)
    p.star(2, -12, Math.round(1.5 + Math.sin(t * Math.PI)), gleam)
  }
  for (let i = 0; i < 5; i++) {
    const x = 7 + i * 1.6,
      y = -7 + Math.sin(i * 4) * 0.9
    p.rect(x, y, 2, 3, '#134555')
    p.rect(x, y, 2, 1, '#5dcc8a')
  }
}

/** @brief 青瓷小碗。装满时月影在水中轻摇，空碗露出钴蓝釉纹。 */
export function bowl(p: Pixel, on: boolean, t: number) {
  const phase = t * Math.PI
  p.oval(0, 0, 10, 1, '#0d0b2799')
  p.rect(-5, -3, 11, 4, ink)
  p.rect(-4, -2, 9, 2, '#6887c7')
  p.rect(-3, -1, 5, 1, '#d3efff')
  for (let row = 0; row < 8; row++) {
    const r = 10 - Math.floor((row * row) / 8)
    p.rect(-r, -10 + row, r * 2 + 1, 2, ink)
    p.rect(-r + 1, -10 + row, r * 2 - 1, 1, '#7294cc')
    p.rect(-r + 2, -10 + row, r + 2, 1, '#cbeeff')
  }
  for (const x of [-6, -2, 2, 6]) {
    p.rect(x, -7, 2, 2, '#42559e')
    p.rect(x + 1, -6, 1, 1, '#7ddfff')
  }
  p.oval(0, -10, 10, 3, ink)
  p.oval(0, -10, 9, 2, '#e3fdff')
  p.oval(0, -10, 8, 1, on ? '#23628f' : '#748fc8')
  p.rect(-7, -9, 3, 1, '#8bdbff')
  p.rect(-2, -8, 6, 1, gleam)
  if (on) {
    const x = Math.round(1.5 * Math.sin(phase))
    p.oval(x, -11, 3, 1, '#ffcd53')
    p.rect(x - 2, -11, 4, 1, gleam)
    p.glow(x, -10, 9, '#fee45d', 0.25)
    const v = Math.cos(phase * 3)
    if (v > 0.15) p.star(-5, -13 + v, Math.round(v * 2), gleam)
  }
}

/** @brief 小蛙有蹲伏和探头两个状态。鼓起喉囊时前脚继续贴地，眼睑每轮合上一次。 */
export function frog(p: Pixel, on: boolean, t: number) {
  const tick = ((t % 2) + 2) % 2
  const rise = on ? 3 : 0,
    puff = on ? Math.max(0, Math.round(Math.sin(tick * Math.PI * 4) * 2)) : 0
  const y = -9 - rise - Math.round(0.6 * Math.sin(tick * Math.PI * 2))
  p.oval(0, 0, 10, 1, '#0c0b288c')
  for (const sign of [-1, 1]) {
    p.oval(sign * 6, -3, 4, 3, ink)
    p.oval(sign * 6, -3, 3, 2, '#178071')
    p.line(sign * 6, -5, sign * 8, -4, '#80dc86')
  }
  p.oval(0, -5, 7, 5, ink)
  p.oval(0, -5, 6, 4, '#1f9f78')
  p.oval(0, -5, 4 + puff, 3 + puff, ink)
  p.oval(0, -5, 3 + puff, 2 + puff, '#ffe9ad')
  p.rect(-2, -5, 4, 1, '#fffed4')
  for (const sign of [-1, 1]) {
    p.line(sign * 5, -6, sign * 4, 0, ink)
    p.line(sign * 4, -6, sign * 3, -1, '#6ada88')
    p.rect(sign * 4 - 1, -1, 3, 2, ink)
    p.rect(sign * 4 - 1, -1, 3, 1, '#81eb84')
  }
  p.oval(0, y, 9, 5, ink)
  p.oval(0, y, 8, 4, '#47bd77')
  p.oval(0, y - 1, 7, 3, '#94eb75')
  for (const sign of [-1, 1]) {
    const x = sign * 5
    p.oval(x, y - 3, 4, 4, ink)
    p.oval(x, y - 3, 3, 3, '#65d264')
    if (tick > 1.7 && tick < 1.91) p.rect(x - 2, y - 3, 5, 1, ink)
    else {
      p.oval(x, y - 3, 2, 2, '#fffac8')
      p.rect(x - 1, y - 4, 2, 3, ink)
      p.rect(x - 1, y - 4, 1, 1, '#fffef7')
    }
    p.rect(x - 1, y + 1, 3, 1, '#ff9368')
  }
  p.rect(-2, y + 2, 5, 1, ink)
  if (puff > 0) p.rect(-1, y + 2, 3, 2, ink)
}
