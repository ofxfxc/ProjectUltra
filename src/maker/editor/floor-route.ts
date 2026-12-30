/** @file 从当前取景的真实世界建立编辑用路线图。事件和追击不会在静态预览里偷偷运行。 */
import { Navigation, objectBody, type World, type Point } from '../../engine/index.ts'
import { gardenSize as unit, type Ink } from '../../kit/index.ts'
import { cols, size } from '../project/ground.ts'

const center = (i: number) => ({ x: ((i % cols) + 0.5) * unit, y: (Math.floor(i / cols) + 0.5) * unit })

/** @brief 一份取景快照只扫描一次全图。角色脚底、静态物件和地面阻挡都参与判断。 */
export class FloorRoutes {
  readonly start: Point
  readonly map: Navigation
  readonly cells: ('blocked' | 'apart' | 'path')[]
  private selected = -1
  private steps: Point[] = []
  length = 0

  constructor(world: World) {
    const { x, y } = world.hero
    this.start = { x, y }
    const props = world.npcs.filter((n) => !n.patrol && !n.passable && !n.zone)
    this.map = props.length
      ? new Navigation({
          bounds: world.room.bounds,
          solids: [...(world.room.solids ?? []), ...props.map(objectBody)],
        })
      : world.navigation
    this.cells = Array.from({ length: size }, (_, i) => {
      const p = center(i)
      return !this.map.walkable(p) ? 'blocked' : this.map.reachable(this.start, p) ? 'path' : 'apart'
    })
  }
  /** @brief 返回从目前出发点走到所选格心的路线，不把可达性当作跨机关的解谜结果。 */
  to(cell: number) {
    if (this.selected !== cell) {
      this.selected = cell
      this.steps =
        this.cells[cell] === 'path' ? [this.start, ...this.map.route(this.start, center(cell))] : []
      this.length = 0
      for (let i = 1; i < this.steps.length; i++) {
        const a = this.steps[i - 1],
          b = this.steps[i]
        this.length += Math.hypot(a.x - b.x, a.y - b.y)
      }
    }
    return this.steps
  }
}

/** @brief 淡紫斜线表示可站立但从起点无法走到的格心。路线及拐角专供编辑器查看。 */
export function drawRoute(c: Ink, route: FloorRoutes, index: number) {
  c.save()
  for (const [i, state] of route.cells.entries()) {
    if (state === 'path') continue
    const { x, y } = center(i)
    c.fillStyle = state === 'blocked' ? '#05091f88' : '#be4fb663'
    c.fillRect(x - 12, y - 12, unit, unit)
    if (state === 'apart') {
      c.fillStyle = '#ffa0e4c7'
      for (let p = -5; p < 5; p += 2) c.fillRect(x + p - 1, y - p, 3, 3)
    }
  }
  const steps = route.to(index)
  if (steps.length) {
    c.beginPath()
    c.moveTo(steps[0].x, steps[0].y)
    for (const p of steps.slice(1)) c.lineTo(p.x, p.y)
    c.lineWidth = 6
    c.lineJoin = 'round'
    c.strokeStyle = '#0b1421'
    c.stroke()
    c.lineWidth = 2
    c.strokeStyle = '#5effcc'
    c.stroke()
    for (const p of steps) {
      c.fillStyle = '#0c1526'
      c.fillRect(p.x - 4, p.y - 4, 8, 8)
      c.fillStyle = '#93ffe4'
      c.fillRect(p.x - 2, p.y - 2, 4, 4)
    }
  }
  c.restore()
}
