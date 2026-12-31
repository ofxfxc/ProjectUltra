/** @file 俯视图的轨迹预检。使用移动代理实际查询的导航器，让弯道和受阻点与排练一致。 */
import type { World, Point } from '../../../engine/index.ts'
import { travelLimits, type Placement } from '../../project/placement.ts'
import { openFoot } from '../../project/ground.ts'
import type { Course } from '../../project/movement.ts'
export interface Leg {
  stop: number
  line: Point[]
  blocked: boolean
  repeat: boolean
}
export function inspectRoute(w: World, course: Course, start?: Point, speed = 74) {
  const legs: Leg[] = []
  let previous = start
  let pixels = 0,
    seconds = 0
  function walk(stop: number, repeat = false) {
    const target = course.points[stop]
    if (!repeat) seconds += target.wait / 1000
    const from = previous ?? target
    const steps = w.navigation.route(from, target)
    const blocked = !steps.length
    const line = [from, ...(blocked ? [target] : steps)]
    legs.push({ stop, line, blocked, repeat })
    if (!blocked && !repeat) {
      for (let j = 1; j < line.length; j++) {
        const a = line[j - 1],
          b = line[j]
        const length = Math.hypot(b.x - a.x, b.y - a.y)
        pixels += length
        seconds += length / (target.pace || speed)
      }
    }
    previous = target
  }
  for (let i = 0; i < course.points.length; i++) walk(i)
  if (course.finish === 'loop' && course.points.length > 1) walk(0, true)
  return { legs, pixels, seconds, blocked: legs.filter((l) => l.blocked).map((l) => l.stop) }
}
/** @brief 对应每个停靠点的屏幕抓取半径。重叠时优先使用当前点，列表仍可逐一选择。 */
export function nearestStop(points: readonly Point[], focus: number, at: Point, radius: number) {
  let best = -1,
    score = radius
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      d = Math.hypot(at.x - p.x, at.y - p.y)
    if (d < score || (d === score && i === focus)) {
      best = i
      score = d
    }
  }
  return best
}

/** @brief 优先在演员前方的空地方向铺下一段。仅为新手选点，不改动拖放坐标或正式游戏的碰撞。 */
export function suggestStop(
  at: Point,
  map: Placement,
  others: readonly Point[],
  visited: readonly Point[],
) {
  const { x, y } = travelLimits(map)
  const free = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v))
  const busy = [...others]
  if (map.spawn.x !== at.x || map.spawn.y !== at.y) busy.push(map.spawn)
  if (map.guide !== false) busy.push(map.post)
  if (map.behavior !== 'absent') busy.push(map.rover)
  let score = Infinity
  let result = { x: at.x, y: at.y }
  // 先比较长直段，再考虑斜线与较短的空隙。墙体代价最高。
  for (const [dx, dy] of [
    [96, 0],
    [-96, 0],
    [0, 96],
    [0, -96],
    [72, 60],
    [-72, 60],
    [72, -60],
    [-72, -60],
    [48, 0],
    [-48, 0],
    [0, 48],
    [0, -48],
  ]) {
    const next = { x: free(at.x + dx, x), y: free(at.y + dy, y) }
    const vx = next.x - at.x,
      vy = next.y - at.y
    const length = Math.hypot(vx, vy)
    if (!length) continue
    let cost = 96 - length
    if (cost >= score) continue
    for (let i = 1; i <= 12; i++) {
      const p = { x: at.x + (vx * i) / 12, y: at.y + (vy * i) / 12 }
      if (map.ground && !openFoot(map.ground, p)) cost += 10000
      if (busy.some((q) => Math.abs(p.x - q.x) < 40 && Math.abs(p.y - q.y) < 52)) cost += 120
      if (visited.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 28)) cost += 16
    }
    if (cost < score) {
      result = next
      score = cost
    }
  }
  return result
}
