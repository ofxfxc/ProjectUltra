/** @file 环境粒子只使用整数像素绘制。位置与寿命来自物理步，镜头重绘不派生新粒子。 */
import type { Particle } from '../../engine/index.ts'
import type { Ink } from '../../player/paint.ts'
import type { Drift } from './seeds.ts'

export function paintMote(c: Ink, p: Readonly<Particle<Drift>>, t: number) {
  const x = Math.round(p.x),
    y = Math.round(p.y),
    r = Math.round(p.size)
  const light = Math.sin(p.age * 3 + (p.data?.origin ?? 0))
  const fade = Math.min(1, t * 13, (1 - t) * 7)
  c.globalAlpha *= Math.max(0, Math.min(1, p.alpha))
  c.fillStyle = p.color
  switch (p.kind) {
    case 'rain': {
      // 离散斜线让雨丝方向跟随横向速度，像素不随子像素滚动糊成一片。
      const lean = p.dx / Math.max(1, Math.abs(p.dy))
      let prev = 0
      for (let k = 2; k < r; k += 2) {
        const dx = Math.round(k * lean)
        c.fillRect(x - dx, y - k, 1, 2)
        if (k === 2 && r >= 9) c.fillRect(x - dx - 1, y - k, 1, 2)
        if (Math.abs(dx - prev) > 1) c.fillRect(x - Math.max(dx, prev), y - k, Math.abs(dx - prev), 1)
        prev = dx
      }
      return true
    }
    case 'splash': {
      const span = Math.round(t * r) + 1
      c.globalAlpha *= 1 - t
      c.fillRect(x - span, y, span * 2, 1)
      const h = Math.round(12 * t * (1 - t))
      c.fillRect(x - span, y - h, 2, 1)
      c.fillRect(x + span, y - h, 1, 1)
      return true
    }
    case 'bubbles': {
      c.globalAlpha *= fade
      const a = Math.max(1, r - 1)
      c.fillRect(x - a + 1, y - a, 2 * a - 1, 1)
      c.fillRect(x + a, y - a + 1, 1, 2 * a - 1)
      c.fillRect(x - a + 1, y + a, 2 * a - 1, 1)
      c.fillRect(x - a, y - a + 1, 1, 2 * a - 1)
      c.fillStyle = '#edffff'
      c.fillRect(x - a + 1, y - a + 1, Math.min(r, 2), 1)
      return true
    }
    case 'fireflies':
    case 'embers': {
      c.globalAlpha *= fade * (0.66 + 0.3 * light)
      const a = c.globalAlpha
      c.globalAlpha *= 0.22
      c.fillRect(x - r, y - 1, 2 * r + 1, 3)
      c.fillRect(x - 1, y - r, 3, 2 * r + 1)
      c.globalAlpha = a
      c.fillRect(x - 1, y - 1, 3, 3)
      c.fillStyle = '#ffffe0'
      c.fillRect(x, y, 1, 1)
      return true
    }
    case 'snow':
      c.globalAlpha *= fade
      c.fillRect(x - 1, y - 1, r, r)
      if (r > 3) {
        c.fillRect(x - 2, y, 6, 1)
        c.fillRect(x, y - 2, 1, 6)
      }
      return true
    case 'petals': {
      c.globalAlpha *= fade
      const a = Math.round(Math.abs(light) * r)
      c.fillRect(x, y, Math.max(2, a), 2)
      c.fillRect(x + 1, y - 1, Math.max(1, a - 2), 4)
      c.fillStyle = light > 0 ? '#ffe9ce' : '#ba4476'
      c.fillRect(x + 1, y - 1, Math.max(1, a - 1), 1)
      return true
    }
    default:
      return false
  }
}
