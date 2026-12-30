/** @file 水闸时钟与来电录音带，地图、肖像和特写共用。 */
import { Pixel, facet } from '../../kit/art/pixel.ts'
import { ink, navy, blue, shell, cyan, mint, rust, brass, cream, gold, white, red } from './pose.ts'

/** @brief 本地时钟。时间使用连续分钟，指针朝向独立于真实浏览器时间。 */
export function tideClock(p: Pixel, x: number, y: number, minutes: number, day: boolean, active = true) {
  const c = p.c
  c.save()
  c.translate(x, y)
  const light = day ? cream : mint
  p.glow(0, 1, 47, day ? '#ff9554' : '#4fd8ff', 0.33)
  for (const [r, color] of [
    [29, ink],
    [28, blue],
    [27, navy],
    [26, ink],
    [25, day ? gold : cyan],
    [24, navy],
    [22, ink],
    [21, '#0b2032'],
  ] as const)
    p.oval(0, 0, r, r, color)
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      u = Math.sin(a),
      v = -Math.cos(a)
    const d = i % 5 === 0
    p.line(u * 20, v * 20, u * (d ? 17 : 20), v * (d ? 17 : 20), d ? light : cyan)
    if (d) {
      p.oval(u * 27, v * 27, 1, 1, ink)
      p.rect(u * 27, v * 27, 1, 1, day ? gold : shell)
    }
  }
  p.line(-15, -16, -10, -20, shell)
  p.line(-14, -17, -8, -21, white)
  const pointer = (a: number, d: number, color: string) => {
    const x = d * Math.sin(a),
      y = -d * Math.cos(a)
    p.line(0, 0, x, y, color)
    p.line(0, -1, x, y - 1, color)
  }
  pointer((minutes * Math.PI) / 360, 11, gold)
  pointer((minutes * Math.PI) / 30, 16, light)
  if (active) {
    p.line(0, 0, -11, 13, red)
    p.oval(-11, 13, 1, 1, cream)
  }
  p.oval(0, 0, 2, 2, brass)
  p.oval(0, 0, 1, 1, cream)
  p.star(-16, -16, 2, white)
  c.restore()
}

/** @brief 模拟磁带盒。两个轮轴旋转，左侧卷芯按播放进度变细。 */
export function cassette(p: Pixel, t: number, f: number, color = gold) {
  p.rect(-33, -20, 67, 41, ink)
  p.rect(-34, -19, 69, 39, ink)
  p.rect(-32, -18, 65, 37, blue)
  p.rect(-31, -17, 63, 35, navy)
  p.rect(-29, -15, 59, 27, color)
  p.rect(-29, -15, 59, 6, cream)
  p.rect(-23, -13, 23, 1, rust)
  p.rect(-23, -11, 18, 1, rust)
  for (let i = 0; i < 4; i++) p.rect(14 + 3 * i, -14, 2, 4, i % 2 ? brass : rust)
  p.rect(-29, 6, 59, 4, red)
  p.rect(-29, 10, 59, 2, brass)
  p.rect(-24, -7, 49, 13, navy)
  p.rect(-22, -8, 45, 15, navy)
  for (const d of [-1, 1]) {
    const x = d * 15
    const r = Math.round(5 + 3 * (d === -1 ? 1 - f : f))
    p.oval(x, -1, r, r, ink)
    p.oval(x, -1, 4, 4, shell)
    p.oval(x, -1, 3, 3, ink)
    for (let n = 0; n < 5; n++) {
      const a = (n * 2 * Math.PI) / 5 + t * 5
      p.rect(x + Math.cos(a) * 3, -1 + Math.sin(a) * 3, 1, 1, white)
    }
  }
  p.rect(-6, -4, 13, 7, ink)
  for (let i = 0; i < 5; i++) p.rect(-4 + i * 2, -3, 1, i === 2 ? 4 : 2, cyan)
  facet(p, ink, [-23, 18], [-18, 10], [18, 10], [23, 18])
  facet(p, blue, [-21, 18], [-17, 11], [17, 11], [21, 18])
  for (const x of [-15, -10, 10, 15]) p.oval(x, 15, 1, 1, ink)
  for (const x of [-30, 30]) for (const y of [-16, 16]) p.rect(x, y, 1, 1, white)
}
