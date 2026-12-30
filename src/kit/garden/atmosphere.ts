/** @file 水上花影、岸边反照和地灯余晖。位置用世界格号确定，时间只控制运动。 */
import type { Ink } from '../../player/paint.ts'
import { Pixel } from '../art/pixel.ts'
import type { GardenTile } from './palette.ts'

/** @brief 限制在格内的稀疏反光与浮萍。两条水纹使用不同周期。 */
export function ripple(c: Ink, x: number, y: number, time: number, seed: number, shallow: boolean) {
  if (seed % 5 > 1) return
  const dx = 2 * Math.round(1.65 * Math.sin((time + seed) * 1.6))
  const dy = 2 * (seed % 6)
  const a = Math.sin(time * 1.9 + seed * 0.83)
  c.fillStyle = a > 0 ? '#6db4dc55' : '#26498777'
  c.fillRect(x + 6 + dx, y + 6 + dy, 8 + 2 * Math.round(a * 3), 2)
  if (seed % 5 === 1) return
  c.fillStyle = '#70e4fa88'
  c.fillRect(x + 8 - dx, y + 10 + dy, 4, 2)
  if (!shallow || seed % 3 === 0) {
    if (a > 0.82) {
      const ax = x + 10 + dx,
        ay = y + 6 + dy
      c.fillStyle = '#b2f1fc'
      c.fillRect(ax - 2, ay, 6, 2)
      if (a > 0.94) c.fillRect(ax, ay - 2, 2, 6)
    }
    return
  }
  c.save()
  c.translate(x, y)
  c.scale(2, 2)
  const p = new Pixel(c)
  const row = 5 + (seed % 2) + Math.round(0.58 * a)
  p.oval(6, row + 2, 4, 2, '#0b203d')
  p.oval(6, row + 1, 4, 2, '#13505b')
  p.oval(5, row, 3, 1, '#257673')
  p.rect(2, row, 3, 1, '#42ac88')
  p.rect(7, row + 1, 3, 1, '#0d2641')
  p.oval(9, row + 3, 1, 1, '#228175')
  if (seed % 4 === 0) {
    p.rect(5, row - 2, 3, 2, '#ba5c96')
    p.rect(4, row - 3, 5, 2, '#f895ad')
    p.rect(6, row - 4, 1, 3, '#fff090')
  }
  c.restore()
}

const halos = new Map<number, HTMLCanvasElement>()
/** @brief 两种半径各共用一张原尺寸软光图，按灯心位置和呼吸相位叠加。 */
export function illuminate(
  c: Ink,
  kind: GardenTile,
  x: number,
  y: number,
  time: number,
  alpha: number,
  cameraX: number,
  cameraY: number,
) {
  const radius = kind === 'light' ? 68 : 32
  let halo = halos.get(radius)
  if (!halo) {
    halo = document.createElement('canvas')
    halo.width = halo.height = radius * 2
    new Pixel(halo.getContext('2d', { willReadFrequently: true })!).glow(
      radius,
      radius,
      radius,
      '#ffa748',
      1,
    )
    halos.set(radius, halo)
  }
  const k = 0.5 + 0.5 * Math.sin(time * 3.7 + (x + cameraX) * 0.12 + (y + cameraY) * 0.3)
  c.globalAlpha = alpha * (kind === 'light' ? 0.19 + k * 0.09 : 0.065 + k * 0.045)
  c.drawImage(halo, x + 12 - radius, y + 12 - radius)
}
