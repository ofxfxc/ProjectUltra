/** @file 把可见轮廓的每条边按碰撞半径内移。自由移动投影到最近边，重力运动沿受力方向求截线。 */
import type { Box, Point } from './model.ts'
import type { Outline } from './outline.ts'

type Support = Point & { offset: number }
const epsilon = 1e-8
const distance = (e: Support, p: Readonly<Point>) => e.x * p.x + e.y * p.y - e.offset
function inset(points: Outline, plane: Support): Outline {
  const next: Point[] = []
  let a = points[points.length - 1]
  let start = distance(plane, a)
  for (const b of points) {
    const end = distance(plane, b)
    if (start < 0 !== end < 0) {
      const t = start / (start - end)
      next.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) })
    }
    if (end >= 0) next.push(b)
    a = b
    start = end
  }
  return next
}

/** @internal 仅在矩形或轮廓变化时重建。边界内正常运动无内存分配。 */
export class Boundary {
  readonly rim: Outline
  private readonly inside: Outline
  private readonly planes: Support[] = []
  private readonly lo: Point = { x: Infinity, y: Infinity }
  private readonly hi: Point = { x: -Infinity, y: -Infinity }
  constructor(points: Outline, box: Box, radius: number) {
    const w = box.right - box.left,
      h = box.bottom - box.top
    const rim = points.map((p) => Object.freeze({ x: box.left + p.x * w, y: box.top + p.y * h }))
    this.rim = Object.freeze(rim)
    let inner: Outline = rim,
      prev = rim[rim.length - 1]
    for (const p of rim) {
      const dx = p.x - prev.x,
        dy = p.y - prev.y,
        len = Math.hypot(dx, dy)
      prev = p
      if (len < 1e-12) continue
      const x = -dy / len,
        y = dx / len
      const e = { x, y, offset: x * p.x + y * p.y + radius }
      this.planes.push(e)
      if (radius) inner = inset(inner, e)
      if (!inner.length) throw new RangeError('战斗框轮廓过小')
    }
    this.inside = inner
    for (const p of inner) {
      this.lo.x = Math.min(this.lo.x, p.x)
      this.hi.x = Math.max(this.hi.x, p.x)
      this.lo.y = Math.min(this.lo.y, p.y)
      this.hi.y = Math.max(this.hi.y, p.y)
    }
  }

  contains(p: Readonly<Point>, radius = 0) {
    for (const e of this.planes) if (distance(e, p) < radius - epsilon) return false
    return true
  }
  confine(p: Point) {
    if (this.contains(p)) return
    let best = Infinity,
      bx = p.x,
      by = p.y
    let a = this.inside[this.inside.length - 1]
    for (const b of this.inside) {
      const dx = b.x - a.x,
        dy = b.y - a.y
      const t = Math.max(
        0,
        Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
      )
      const x = a.x + t * dx,
        y = a.y + t * dy
      const d = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d < best) {
        best = d
        bx = x
        by = y
      }
      a = b
    }
    p.x = bx
    p.y = by
  }
  span(p: Readonly<Point>, horizontal: boolean) {
    const axis = horizontal ? 'x' : 'y',
      cross = horizontal ? 'y' : 'x'
    const side = Math.max(this.lo[cross], Math.min(this.hi[cross], p[cross]))
    let lo = this.lo[axis],
      hi = this.hi[axis]
    for (const e of this.planes) {
      const d = e[axis]
      if (Math.abs(d) < 1e-12) continue
      const bound = (e.offset - side * e[cross]) / d
      if (d > 0) lo = Math.max(lo, bound)
      else hi = Math.min(hi, bound)
    }
    return { side, lo, hi: Math.max(hi, lo) }
  }
}
