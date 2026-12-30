/** @file 房间导航。直线测试与按需建立的通道连通图共享同一份扩张障碍。 */
import type { Point, Rect, Room } from './model.ts'
import { screen } from './terrain.ts'
import { checkBody } from './body.ts'
import type { Corner, Extent } from './corridors.ts'
import { Frontier } from './frontier.ts'
import { Visibility, unobstructed } from './visibility.ts'

const feet: Rect = { x: -7, y: -3, w: 14, h: 6 }
function distance(a: Point, b: Point) {
  const x = a.x - b.x,
    y = a.y - b.y
  return Math.sqrt(x * x + y * y)
}

/** @brief 绕拐角后的弦必须穿墙或与角相切，否则可以缩短路线。 */
function taut(p: Point, q: Corner, r: Corner) {
  const ax = (p.x - q.x) * q.sx,
    ay = (p.y - q.y) * q.sy,
    bx = (r.x - q.x) * q.sx,
    by = (r.y - q.y) * q.sy
  return (
    (ax > 0 && ay <= 0 && bx <= 0 && by > 0 && ax * by >= ay * bx) ||
    (ax <= 0 && ay > 0 && bx > 0 && by <= 0 && ax * by <= ay * bx)
  )
}

/** @brief A* 按路径长度和到终点的直线下界排序。返回值绝不暴露可变的图节点。 */
function search(graph: Visibility, walls: Extent[], a: Point, b: Point) {
  const nodes = graph.corners,
    first = nodes.length
  const cost = new Float64Array(first + 1).fill(Infinity)
  const open = new Frontier(first + 1)
  const parent = new Int32Array(first + 1)
  cost[first] = 0
  open.lower(first, 0)
  while (open.length) {
    const index = open.take()
    const p = nodes[index] ?? a
    if (index !== first && unobstructed(walls, p, b)) {
      const path: Point[] = [{ x: b.x, y: b.y }]
      for (let i = index; i !== first; i = parent[i]) path.push({ x: nodes[i].x, y: nodes[i].y })
      return path.reverse()
    }
    const previous = nodes[parent[index]] ?? a
    for (const q of graph.links(p, index)) {
      const j = q.index
      if (open.closed(j) || (index !== first && !taut(previous, nodes[index], q))) continue
      const next = cost[index] + distance(p, q)
      if (next >= cost[j]) continue
      parent[j] = index
      cost[j] = next
      open.lower(j, next + distance(q, b))
    }
  }
  return []
}

/** @brief 一份静态地形的任意角寻路。世界更换地形时更新 world.navigation，旧快照仍可单独查询。 */
export class Navigation {
  private readonly bounds: Extent
  private readonly walls: Extent[] = []
  private graph?: Visibility

  /**
   * @param room 按照脚底中心限制的 bounds 和当前已启用的矩形 solids。不会自动加入移动角色。
   * @param body 相对移动锚点的局部占地，默认和地图角色一样为 14 × 6。
   */
  constructor(room: Pick<Room, 'bounds' | 'solids'>, body: Rect = feet) {
    checkBody(body)
    const area = room.bounds ?? screen
    checkBody(area)
    const bounds = (this.bounds = { l: area.x, r: area.x + area.w, t: area.y, b: area.y + area.h })
    for (const r of room.solids ?? []) {
      checkBody(r)
      const box = {
        l: r.x - (body.x + body.w),
        r: r.x + r.w - body.x,
        t: r.y - (body.y + body.h),
        b: r.y + r.h - body.y,
      }
      if (box.l < bounds.r && box.r > bounds.l && box.t < bounds.b && box.b > bounds.t)
        this.walls.push(box)
    }
  }
  private inside(p: Point) {
    const b = this.bounds
    return (
      Number.isFinite(p.x) &&
      Number.isFinite(p.y) &&
      p.x >= b.l &&
      p.x <= b.r &&
      p.y >= b.t &&
      p.y <= b.b
    )
  }
  private graphForRoom() {
    return (this.graph ??= new Visibility(this.bounds, this.walls))
  }

  /** @brief 脚底可站立。与障碍边界相切仍算可通行。 */
  walkable(p: Point) {
    return this.inside(p) && unobstructed(this.walls, p, p)
  }

  /** @brief 两个端点和整段脚底轨迹均可通行时返回 true。 */
  clear(a: Point, b: Point) {
    return this.inside(a) && this.inside(b) && unobstructed(this.walls, a, b)
  }

  /** @brief 含绕行的可达性。反复查询同一地形时复用通道分组。 */
  reachable(a: Point, b: Point) {
    if (!this.inside(a) || !this.inside(b)) return false
    if (!this.walls.length) return true
    const graph = this.graphForRoom()
    return graph.map ? graph.map.connected(a, b) : this.route(a, b).length > 0
  }

  /** @brief 返回不含起点、包含目标的折线；原地返回一个点，任一点无效或被隔开时返回空数组。 */
  route(a: Point, b: Point): Point[] {
    if (!this.inside(a) || !this.inside(b)) return []
    if (unobstructed(this.walls, a, b)) return [{ x: b.x, y: b.y }]
    const graph = this.graphForRoom()
    if (graph.map ? !graph.map.connected(a, b) : !this.walkable(a) || !this.walkable(b)) return []
    return search(graph, this.walls, a, b)
  }
}
