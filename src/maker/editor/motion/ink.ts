/** @file 编辑视图只在世界坐标系画辅助线。切到正式镜头时交给相机处理投影。 */
import { sightArea, type Point, type World } from '../../../engine/index.ts'
import { travelArea } from '../../project/placement.ts'
import { patrol } from '../../project/movement.ts'
import type { Leg } from './paths.ts'
import type { RouteBook } from './book.ts'

type Context = CanvasRenderingContext2D
const mint = '#80ffdc',
  gold = '#ffda68',
  rose = '#ff698e',
  edge = '#090d23'

function link(c: Context, leg: Leg, focus: boolean) {
  const color = leg.blocked ? rose : focus ? gold : mint
  c.beginPath()
  for (const p of leg.line) c.lineTo(p.x, p.y)
  c.lineWidth = 6
  c.lineJoin = 'round'
  c.strokeStyle = edge
  c.stroke()
  c.lineWidth = 3
  c.setLineDash(leg.blocked ? [3, 6] : leg.repeat ? [12, 8] : [7, 5])
  c.strokeStyle = color
  c.stroke()
  c.setLineDash([])
  const a = leg.line.at(-2)!,
    b = leg.line.at(-1)!
  const dx = b.x - a.x,
    dy = b.y - a.y
  if (Math.hypot(dx, dy) < 44) return
  c.save()
  c.translate((a.x + b.x) / 2, (a.y + b.y) / 2)
  c.rotate(Math.atan2(dy, dx))
  c.beginPath()
  c.moveTo(-4, -6)
  c.lineTo(6, 0)
  c.lineTo(-4, 6)
  c.closePath()
  c.lineWidth = 3
  c.strokeStyle = edge
  c.stroke()
  c.fillStyle = color
  c.fill()
  c.restore()
}
function tag(c: Context, p: Point, n: number, color: string, live: boolean) {
  c.save()
  const size = live ? 7 : 13
  c.translate(p.x, p.y)
  c.fillStyle = color
  c.strokeStyle = edge
  c.lineWidth = 3
  c.beginPath()
  c.arc(0, 0, size, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  if (!live) {
    c.fillStyle = edge
    c.font = 'bold 15px system-ui,sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(String(n + 1), 0, 0.5)
  }
  c.restore()
}

export function guides(
  c: Context,
  b: RouteBook,
  w: World,
  legs: Leg[],
  live: boolean,
  snap: boolean,
  show: boolean,
) {
  c.save()
  const selected = b.actor
  const actor = selected ? w.agent(selected.id) : undefined
  const area = travelArea(b.page.map)
  if (!live) {
    c.fillStyle = '#08052353'
    c.fillRect(0, 0, 768, 432)
    c.strokeStyle = '#dbdaff72'
    c.setLineDash([4, 8])
    c.strokeRect(area.x + 0.5, area.y + 0.5, area.w, area.h)
    c.setLineDash([])
    if (snap) {
      c.fillStyle = '#b6fcff77'
      for (let x = area.x; x <= area.x + area.w; x += 24)
        for (let y = area.y; y <= area.y + area.h; y += 24) c.fillRect(x - 1, y - 1, 2, 2)
    }
  }
  if (selected) {
    const at = actor ?? selected
    const chase = selected.motion && patrol(selected.motion).chase
    if (show && chase) {
      const observer = actor ?? { ...selected, dir: selected.motion!.dir, state: 'patrol' as const }
      c.beginPath()
      for (const p of sightArea(observer, chase, w.room)) c.lineTo(p.x, p.y)
      c.closePath()
      c.fillStyle = actor?.state === 'chase' ? '#ff759435' : '#ffef7433'
      c.strokeStyle = '#ffdd68c9'
      c.lineWidth = 1.5
      c.fill()
      c.stroke()
    }
    // 角色标记留在脚底，避免盖住脸部和头顶的追击提示。
    c.beginPath()
    c.ellipse(at.x, at.y, 19, 7, 0, 0, Math.PI * 2)
    c.strokeStyle = edge
    c.lineWidth = 5
    c.stroke()
    c.strokeStyle = gold
    c.lineWidth = 2.5
    c.stroke()
  }
  const focus = live ? actor?.journey?.index : b.step
  if (show) for (const part of legs) link(c, part, part.stop === focus)
  const points = b.path?.points ?? []
  const blocked = new Set(legs.filter((l) => l.blocked).map((l) => l.stop))
  for (const [n, p] of points.entries())
    if (n !== focus) tag(c, p, n, blocked.has(n) ? rose : mint, live)
  if (focus !== undefined && points[focus])
    tag(c, points[focus], focus, blocked.has(focus) ? rose : gold, live)
  c.restore()
}
