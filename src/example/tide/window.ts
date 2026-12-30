/** @file 岬角灯室。城市和锻铁窗格合成一次，秒针、流星与水纹跟随演出时间。 */
import { Pixel, facet, layer, random } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import { gold, ink, plum } from './figures.ts'

const sill = '#321f4a',
  roof = '#160f2e',
  metal = '#0d091e'
let still: HTMLCanvasElement | undefined
function dial(p: Pixel) {
  p.glow(192, 52, 86, '#a53483', 0.38)
  const c = p.c
  c.save()
  c.translate(192, 54)
  for (const [r, h] of [
    [53, '#28193f'],
    [51, '#85455f'],
    [50, '#341c4e'],
    [46, '#a24e6b'],
    [45, '#682d5d'],
  ] as const)
    p.oval(0, 0, r, r, h)
  const g = c.createLinearGradient(0, -44, 0, 32)
  g.addColorStop(0, '#442453')
  g.addColorStop(0.58, '#874066')
  g.addColorStop(1, '#d06472')
  p.oval(0, 0, 44, 44, g)
  for (let i = 0; i < 60; i++) {
    const q = (i * Math.PI) / 30,
      co = Math.cos(q),
      si = Math.sin(q)
    if (i % 5) p.rect(48 * co, 48 * si, 1, 1, '#844665')
    else {
      const n = i % 15 ? 6 : 10
      for (let k = 0; k < n; k++) {
        const w = k < 2 || k >= n - 2 ? 1 : 2
        p.rect((45 - k) * co - w / 2, (45 - k) * si - w / 2, w, w, '#ff9a75')
      }
      p.star(co * 48, si * 48, i % 15 ? 1 : 2, '#ffb677')
    }
  }
  c.restore()
}

function picture(p: Pixel) {
  const r = random(321)
  const g = p.c.createLinearGradient(0, 0, 0, 136)
  for (const [n, v] of [
    [0, '#080623'],
    [0.36, '#2c164a'],
    [0.6, '#8a355e'],
    [0.63, '#572852'],
    [0.68, '#291945'],
    [1, '#0c0921'],
  ] as const)
    g.addColorStop(n, v)
  p.rect(0, 0, 384, 136, g)
  for (let i = 0; i < 254; i++) p.rect(384 * r(), 70 * r(), 1, 1, r() < 0.12 ? '#dd8fb5' : '#533263')
  for (let x = 12; x < 384; x += 56) p.star(x, r() * 41, 1, '#aa6798')
  dial(p)
  for (let i = 0; i < 42; i++) {
    const x = r() * 384,
      y = r() * 29 + 44
    p.rect(x, y, 5 + 40 * r(), 1, r() > 0.5 ? '#9d4270' : '#4d285a')
  }
  // 窗下的岛链和最后几栋还亮着灯的房子
  for (const side of [0, 1]) {
    const base = 77 + 5 * side
    for (let i = 0; i < 384; ) {
      const w = Math.floor(3 + 8 * r()),
        h = Math.floor(2 + 16 * r()) + (Math.abs(i - 192) > 78 ? 9 : 0)
      const y = base - h
      const tint = side ? roof : '#472052'
      p.rect(i, y, w, h, tint)
      if (r() < 0.42) {
        facet(p, tint, [i, y], [i + Math.floor(w / 2), y - 2 - w * 0.45], [i + w - 1, y])
        if (h > 13) p.rect(i + w / 2, y - 11, 1, 8, tint)
      }
      for (let j = 2; j < h - 1; j += 4)
        for (let k = 1; k < w - 1; k += 3)
          if (r() < 0.32) p.rect(i + k, y + j, 1, 2, side ? '#c56573' : '#9b4b7b')
      i += w + Math.floor(2 * r())
    }
  }
  p.rect(0, 82, 384, 1, '#150c26')
  for (let i = 0; i < 220; i++) {
    const x = 384 * r(),
      y = 84 + 26 * r()
    p.rect(x, y, 2 + r() * 16, 1, r() > 0.5 ? sill : '#432459')
  }
  // 顶拱、下沿和向消失点收束的砖缝
  for (const flip of [false, true]) {
    const c = p.c
    c.save()
    if (flip) {
      c.translate(384, 0)
      c.scale(-1, 1)
    }
    facet(p, metal, [0, 0], [134, 0], [92, 7], [55, 29], [24, 71], [0, 93])
    p.line(134, 0, 91, 8, plum)
    p.line(91, 8, 55, 30, plum)
    p.line(55, 30, 24, 72, plum)
    for (let i = 0; i < 3; i++) {
      const x = 28 + i * 49
      const y = i === 0 ? 56 : i === 1 ? 16 : 0
      p.rect(x, y, 4, 105 - y, metal)
      p.rect(x, y, 1, 105 - y, '#5b2f54')
      for (const v of [59, 84, 101]) {
        p.rect(x - 2, v, 8, 4, metal)
        p.rect(x - 2, v, 8, 1, '#6e3555')
      }
    }
    c.restore()
  }
  p.rect(0, 100, 384, 5, metal)
  p.rect(0, 101, 384, 1, '#723453')
  p.rect(0, 105, 384, 31, '#100c24')
  for (let i = -9; i <= 9; i++) {
    p.line(192 + 23 * i, 105, 192 + 55 * i, 136, '#28173b')
    p.line(193 + 23 * i, 105, 193 + 55 * i, 136, '#07061c')
  }
  for (const y of [106, 110, 118, 132]) {
    p.rect(0, y, 384, 1, '#291941')
    p.rect(0, y + 1, 384, 1, '#09071b')
  }
  // 对手两侧保持深色，让小号角色在晚霞上还有清晰的边线。
  for (const x of [0, 384]) {
    const dim = p.c.createLinearGradient(x, 0, 192, 0)
    dim.addColorStop(0, '#060319cd')
    dim.addColorStop(0.62, '#06031973')
    dim.addColorStop(1, '#06031900')
    p.rect(x ? 192 : 0, 0, 192, 136, dim)
  }
}

/** @brief 表面高光和包边留在缓存外，时针收信后才开始倒转。 */
export function lanternRoom(c: Ink, time: number, backward: boolean) {
  still ??= layer(picture, 768, 272)
  c.drawImage(still, 0, 0)
  c.save()
  c.scale(2, 2)
  const p = new Pixel(c)
  for (let i = 0; i < 17; i++) {
    const x = 186 + Math.sin(i * 6.9 - time * 1.6) * 31
    p.rect(x, 84 + i, 2 + ((i * 7) % 14), 1, i % 3 ? '#964262' : '#c75a6b')
  }
  const angle = ((Math.floor(time * 2) * Math.PI) / 30) * (backward ? -1 : 1)
  for (const [r, q] of [
    [37, angle],
    [23, -0.83],
  ]) {
    const sx = Math.sin(q),
      sy = -Math.cos(q)
    for (let k = -1; k <= 1; k++)
      p.line(192 + k, 54, 192 + sx * r + k, 54 + sy * r, k === 0 ? '#cc755e' : '#4f254c')
  }
  p.oval(192, 54, 4, 4, ink)
  p.oval(192, 54, 2, 2, gold)
  for (let j = 0; j < 23; j++) {
    const t = (j * 11.2 + time * 0.63) % 12
    const x = (41 * j + 8 * t) % 384,
      y = (11 * j + 6 * t) % 98
    p.rect(x, y, t % 4 < 2 ? 1 : 2, 1, j % 3 ? '#be6770' : '#f4b085')
  }
  c.restore()
}
