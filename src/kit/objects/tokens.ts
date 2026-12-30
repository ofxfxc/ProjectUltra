/** @file 三种可拾取物。所有动作相对脚下的影子运动。 */
import type { Pixel } from '../art/pixel.ts'

const ink = '#180e2c'

/** @brief 转动的中空铜币。边缘厚度与正面宽度跟随同一角度。 */
export function coin(p: Pixel, t: number) {
  const phase = t * Math.PI
  const y = -10 + Math.round(1.6 * Math.sin(phase * 2))
  const width = Math.round(5 * Math.abs(Math.cos(phase)))
  const edge = Math.round(1.5 * Math.sin(phase))
  p.oval(0, 0, 6, 1, '#0b0e2b99')
  p.glow(0, y, 14, '#ff9421', 0.19)
  p.oval(edge, y, width + 2, 7, ink)
  p.oval(edge, y, width + 1, 6, '#c0602d')
  p.oval(-edge, y, width + 2, 7, ink)
  p.oval(-edge, y, width + 1, 6, '#ffb41f')
  if (width > 0) {
    p.oval(-edge, y - 1, width, 5, '#ffef89')
    p.oval(-edge, y, Math.max(1, width - 1), 4, '#d47027')
    p.rect(-edge, y - 2, 1, 5, '#ffbf37')
    if (width >= 3) {
      p.rect(-edge - 1, y - 2, 3, 5, '#ffcc41')
      p.rect(-edge - 1, y - 1, 3, 2, '#682c3a')
    }
  }
  if (width >= 4) p.star(-edge - 3, y - 5, width === 5 ? 3 : 1, '#ffffc6')
}

/** @brief 冒热气的瓷杯。蒸汽上升，杯子与茶面共用锚点。 */
export function tea(p: Pixel, t: number) {
  const y = -8 + Math.round(Math.sin(t * Math.PI))
  p.oval(0, 0, 8, 1, '#0c0e2a99')
  p.oval(5, y - 1, 4, 4, ink)
  p.oval(5, y - 1, 3, 3, '#8fb5eb')
  p.oval(5, y - 1, 2, 2, ink)
  p.oval(-1, y, 7, 6, ink)
  p.oval(-1, y - 1, 6, 6, '#7299d2')
  p.oval(-2, y - 2, 5, 5, '#e4ffff')
  p.oval(-1, y - 5, 7, 3, ink)
  p.oval(-1, y - 5, 6, 2, '#fffade')
  p.oval(-1, y - 5, 5, 1, '#bc5427')
  p.rect(-4, y - 6, 3, 1, '#ffc33c')
  p.rect(-4, y, 7, 2, '#207291')
  p.rect(-2, y, 3, 1, '#30d8d4')
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.5 + i / 3) % 1
    p.rect(-3 + i + Math.sin(12 * u + i), y - 9 - u * 7, 2, 2, u > 0.68 ? '#a8d8fc88' : '#fff8d9cb')
  }
}

/** @brief 复苏果实。两片叶和果肉分别绘制，跳动时保留地面投影。 */
export function fruit(p: Pixel, t: number) {
  const peak = Math.pow(Math.max(0, Math.cos(t * Math.PI * 2)), 6)
  const y = -8 - Math.round(2 * peak)
  p.oval(0, 0, 7, 1, '#0a0b2c99')
  p.glow(0, y, 14, '#fb376c', 0.15 + 0.22 * peak)
  p.line(0, y - 4, 1, y - 10, ink)
  p.oval(3, y - 9, 3, 2, ink)
  p.oval(3, y - 9, 2, 1, '#53faab')
  p.oval(-2, y - 3, 5, 5, ink)
  p.oval(3, y - 3, 5, 5, ink)
  for (let i = 0; i < 8; i++) p.rect(i - 7, y - 2 + i, 16 - 2 * i, 1, ink)
  for (const x of [-2, 3]) p.oval(x, y - 3, 4, 4, '#ff4463')
  for (let i = 0; i < 7; i++) p.rect(i - 6, y - 2 + i, 14 - 2 * i, 1, i > 3 ? '#c4285e' : '#ff4463')
  p.rect(-3, y - 6, 2, 1, '#fff7df')
  p.rect(-4, y - 5, 1, 2, '#ffd4d5')
  p.rect(4, y - 6, 2, 1, '#ffaba3')
}
