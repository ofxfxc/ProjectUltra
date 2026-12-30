/** @file 俯视图的轨迹预检。使用移动代理实际查询的导航器，让弯道和受阻点与排练一致。 */
import type { World, Point } from '../../../engine/index.ts'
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
