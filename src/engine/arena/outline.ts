/** @file 战斗框的凸轮廓。坐标按外接矩形归一化，边序不绑死顶点编号。 */
import type { Box, Point } from './model.ts'

/** @brief 依次沿边给出的 3 至 64 个顶点。坐标范围为 [0,1]，不重复首点。省略时为整个矩形。 */
export type Outline = readonly Readonly<Point>[]
export const rectangle: Outline = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
]
const eps = 1e-10

/** @brief 内接正多边形。默认从正上方开始，4 表示菱形，32 或 48 适合圆形舞台。 */
export function regularOutline(sides = 32, angle = -Math.PI / 2): Outline {
  if (!Number.isInteger(sides) || sides < 3 || sides > 64 || !Number.isFinite(angle))
    throw new RangeError('战斗框顶点数或起始角无效')
  const start = angle % (2 * Math.PI)
  return Array.from({ length: sides }, (_, i) => {
    const a = start + (2 * Math.PI * i) / sides
    return { x: (1 + Math.cos(a)) / 2, y: (1 + Math.sin(a)) / 2 }
  })
}

/** @internal 允许顺时针或逆时针输入。每条边都是支撑线，拒绝自交、多绕、重复和凹形。 */
export function validateOutline(points: Outline): Outline {
  if (!Array.isArray(points) || points.length < 3 || points.length > 64)
    throw new RangeError('战斗框轮廓需要 3 至 64 个顶点')
  const list = Array.from(points, (p) => {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1)
      throw new RangeError('战斗框轮廓超出单位矩形')
    return { x: p.x, y: p.y }
  })
  const n = list.length
  const area = list.reduce((s, p, i) => {
    const q = list[(i + 1) % n]
    return s + p.x * q.y - p.y * q.x
  }, 0)
  if (area < 0) list.reverse()
  list.forEach((p, i) => {
    const j = (i + 1) % n
    const q = list[j]
    const dx = q.x - p.x,
      dy = q.y - p.y
    for (let k = 0; k < n; k++) {
      if (k === i || k === j) continue
      const a = list[k]
      if (dx * (a.y - p.y) - dy * (a.x - p.x) <= eps)
        throw new RangeError('战斗框轮廓须为无重复、无共线顶点的凸多边形')
    }
  })
  return list
}

/** @internal 用物理像素度量到每条边的有向距离，保证中心能容纳碰撞圆。 */
export function checkRoom(points: Outline, b: Box, r: number) {
  const w = b.right - b.left,
    h = b.bottom - b.top
  let last = points[points.length - 1]
  for (const p of points) {
    const dx = w * (p.x - last.x),
      dy = h * (p.y - last.y)
    if (dx * (0.5 - last.y) * h - dy * (0.5 - last.x) * w <= (r + 1e-8) * Math.hypot(dx, dy))
      throw new RangeError('战斗框轮廓中心无法容纳灵魂')
    last = p
  }
}

/** @internal 合并两组边的极角。每对顶点之间做线性插值即得到加权 Minkowski 和，整段过渡保持凸性。 */
export function interpolateOutline(a: Outline, b: Outline) {
  const edges = (points: Outline, side: 0 | 1) =>
    points.map((p, i) => {
      const q = points[(i + 1) % points.length]
      return { angle: Math.atan2(q.y - p.y, q.x - p.x), i, side }
    })
  const sorted = [...edges(a, 0), ...edges(b, 1)].sort((u, v) => u.angle - v.angle)
  const indices = [sorted.find((e) => e.side === 0)!.i, sorted.find((e) => e.side === 1)!.i]
  const pairs: { from: Readonly<Point>; to: Readonly<Point> }[] = []
  for (let i = 0; i < sorted.length; i++) {
    const { angle, side } = sorted[i]
    if (!i || angle !== sorted[i - 1].angle) pairs.push({ from: a[indices[0]], to: b[indices[1]] })
    indices[side] = (indices[side] + 1) % (side ? b.length : a.length)
  }
  if (pairs.length > 256) throw new RangeError('过多未完成的轮廓过渡，请先完成当前变形')
  return (t: number): Outline => {
    if (t <= 0) return a
    if (t >= 1) return b
    const list: Point[] = []
    for (const { from, to } of pairs) {
      const x = from.x + (to.x - from.x) * t,
        y = from.y + (to.y - from.y) * t
      const prev = list.at(-1)
      if (!prev || Math.abs(x - prev.x) + Math.abs(y - prev.y) > eps) list.push({ x, y })
    }
    if (
      list.length > 1 &&
      Math.abs(list[0].x - list.at(-1)!.x) + Math.abs(list[0].y - list.at(-1)!.y) <= eps
    )
      list.pop()
    return list
  }
}

/** @internal 同轮攻击允许使用不同的轮廓起点和绕序。这里的输入已经过规范化。 */
export function equivalentOutline(a: Outline = rectangle, b: Outline = rectangle) {
  if (a === b) return true
  if (a.length !== b.length) return false
  const same = (p: Readonly<Point>, q: Readonly<Point>) =>
    Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < eps
  const offset = b.findIndex((p) => same(p, a[0]))
  return offset >= 0 && a.every((p, i) => same(p, b[(i + offset) % b.length]))
}
