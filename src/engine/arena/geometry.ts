/** @file 弹幕窄相检测。返回到未扩张几何体的最短距离平方，不分配临时点。 */
import type { Bullet } from './model.ts'

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

function linePoint(x: number, y: number, dx: number, dy: number) {
  const l = dx * dx + dy * dy
  const t = l ? clamp(-(x * dx + y * dy) / l, 0, 1) : 0
  return (x + dx * t) ** 2 + (y + dy * t) ** 2
}

function rectPoint(x: number, y: number, w: number, h: number) {
  return Math.max(0, Math.abs(x) - w) ** 2 + Math.max(0, Math.abs(y) - h) ** 2
}

// 先裁剪线段。没有相交时，最近点至少有一端是线段端点或矩形顶点。
function lineRect(x: number, y: number, dx: number, dy: number, w: number, h: number) {
  let lo = 0,
    hi = 1
  if (dx === 0) {
    if (Math.abs(x) > w) lo = 2
  } else {
    const a = (-w - x) / dx,
      b = (w - x) / dx
    lo = Math.max(lo, Math.min(a, b))
    hi = Math.min(hi, Math.max(a, b))
  }
  if (dy === 0) {
    if (Math.abs(y) > h) lo = 2
  } else {
    const a = (-h - y) / dy,
      b = (h - y) / dy
    lo = Math.max(lo, Math.min(a, b))
    hi = Math.min(hi, Math.max(a, b))
  }
  if (lo <= hi) return 0
  return Math.min(
    rectPoint(x, y, w, h),
    rectPoint(x + dx, y + dy, w, h),
    linePoint(x + w, y + h, dx, dy),
    linePoint(x - w, y + h, dx, dy),
    linePoint(x + w, y - h, dx, dy),
    linePoint(x - w, y - h, dx, dy),
  )
}

/** @brief 相对运动连续判定。矩形用真实圆角扩张，旋转期间分段近似局部弧线。 */
export function distanceSquared(
  b: Bullet,
  x: number,
  y: number,
  ex: number,
  ey: number,
  prevAngle: number,
) {
  const shape = b.shape
  if (!shape) return linePoint(x, y, ex - x, ey - y)
  const w = (shape.type === 'rect' ? shape.width : shape.length) * 0.5
  const h = shape.type === 'rect' ? shape.height * 0.5 : 0
  const radians = b.angle - prevAngle
  const segments = Math.min(48, Math.max(1, Math.ceil(Math.abs(radians) * Math.sqrt(b.extent))))
  let cos = Math.cos(prevAngle),
    sin = Math.sin(prevAngle)
  let ox = cos * x + sin * y,
    oy = cos * y - sin * x
  let result = Infinity
  for (let i = 1; i <= segments; i++) {
    const u = i / segments
    if (radians) {
      const a = prevAngle + u * radians
      cos = Math.cos(a)
      sin = Math.sin(a)
    }
    const px = x + (ex - x) * u,
      py = y + (ey - y) * u
    const nx = cos * px + sin * py,
      ny = cos * py - sin * px
    result = Math.min(result, lineRect(ox, oy, nx - ox, ny - oy, w, h))
    if (!result) break
    ox = nx
    oy = ny
  }
  return result
}

/** @brief 形状外的圆角半径。矩形直接按宽高检测。 */
export function roundness(b: Bullet) {
  return b.shape?.type === 'rect' ? 0 : b.radius
}
