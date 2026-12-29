import type { Box, Point, RailMap } from './model.ts'
import { clamp } from './geometry.ts'

/** @brief 轨道控制器。横线模式允许左右平移，路网模式只在节点处改变路线。 */
export class Rails {
  readonly lanes: number
  readonly map?: RailMap
  private last = 0
  private lane = 0
  private index = 0
  private next = 0
  private mix = 0

  /** @brief 检查归一化路网，过滤零长度边及越界的起点。 */
  constructor(map?: RailMap, lanes = 3) {
    this.lanes = lanes
    if (!Number.isSafeInteger(lanes) || lanes < 1 || lanes > 64) throw RangeError('轨道数量无效')
    if (map) {
      const valid = (i: number) => Number.isSafeInteger(i) && i >= 0 && i < map.nodes.length
      if (
        !valid(map.start ?? 0) ||
        !map.edges.length ||
        !map.nodes.every(({ x, y }) => [x, y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1)) ||
        !map.edges.every(
          ([i, j]) =>
            valid(i) &&
            valid(j) &&
            (map.nodes[i].x !== map.nodes[j].x || map.nodes[i].y !== map.nodes[j].y),
        )
      )
        throw RangeError('路网节点或连接无效')
    }
    this.map = map
  }

  /** @brief 将节点或横向轨道编号换算成随边界变化的局部像素位置。 */
  point(box: Box, i: number, r: number): Point {
    const node = this.map?.nodes[i]
    const u = node?.x ?? 0.5,
      v = node?.y ?? (i + 1) / (this.lanes + 1)
    return {
      x: box.left + r + u * (box.right - box.left - 2 * r),
      y: box.top + r + v * (box.bottom - box.top - 2 * r),
    }
  }

  /** @brief 切换到轨道模式时进入指定起点或中间轨道。 */
  enter(actor: Point, box: Box, r: number) {
    this.index = this.next = this.map?.start ?? 0
    this.last = this.mix = 0
    this.lane = Math.floor(this.lanes / 2)
    const p = this.point(box, this.map ? this.index : this.lane, r)
    if (this.map) actor.x = p.x
    actor.y = p.y
  }

  /** @brief 横轨模式按键边沿换轨，路网可逆向或保持移动到交点。 */
  step(actor: Point, box: Box, r: number, dx: number, dy: number, distance: number, pointer?: Point) {
    const graph = this.map
    if (!graph) {
      const key = Math.sign(dy)
      if (pointer) {
        let best = Infinity
        for (let i = 0; i < this.lanes; i++) {
          const d = Math.abs(this.point(box, i, r).y - pointer.y)
          if (d < best) {
            best = d
            this.lane = i
          }
        }
      } else if (key && key !== this.last) this.lane = clamp(this.lane + key, 0, this.lanes - 1)
      this.last = key
      const step = distance * 3.5
      actor.y += clamp(this.point(box, this.lane, r).y - actor.y, -step, step)
      actor.x += pointer ? clamp(dx, -distance, distance) : Math.sign(dx) * distance
      return
    }
    const origin = this.point(box, this.index, r)
    const length = Math.hypot(dx, dy)
    if (this.next === this.index && length > 1e-6) {
      let best = 0.38
      for (const [a, b] of graph.edges) {
        if (a !== this.index && b !== this.index) continue
        const other = a === this.index ? b : a
        const p = this.point(box, other, r)
        const x = p.x - origin.x,
          y = p.y - origin.y
        const score = (dx * x + dy * y) / (Math.hypot(x, y) * length)
        if (score > best) {
          best = score
          this.next = other
        }
      }
    }
    const dest = this.point(box, this.next, r)
    const vx = dest.x - origin.x,
      vy = dest.y - origin.y
    const span = Math.hypot(vx, vy)
    if (span > 1e-8) {
      const sign = dx * vx + dy * vy < 0 ? -1 : 1
      this.mix = clamp(this.mix + (sign * distance) / span, 0, 1)
    } else this.mix = 0
    actor.x = origin.x + vx * this.mix
    actor.y = origin.y + vy * this.mix
    if (this.mix === 1) {
      this.index = this.next
      this.mix = 0
    }
    if (!this.mix) this.next = this.index
  }
}
