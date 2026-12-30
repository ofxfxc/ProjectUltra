/** @file 把关卡里的实际轨迹、视野和接触半径叠到地图上。只供编辑器使用。 */
import { sightArea, canSee, type Point, type World } from '../../engine/index.ts'
import { frame, text, type Ink } from '../../kit/index.ts'
import { travelArea, targets, type Placement, type Target } from '../project/placement.ts'

export const pinColors = {
  spawn: '#65f5e2',
  post: '#aebcff',
  rover: '#ff869e',
  turn: '#ffdb64',
}
export function markers(map: Placement) {
  const list = map.behavior === 'absent' ? targets.slice(0, 2) : targets
  return map.guide === false ? list.filter((k) => k !== 'post') : list
}

function trace(c: Ink, points: readonly Point[], color: string, shade = false) {
  if (!points.length) return
  c.beginPath()
  c.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y)
  if (shade) {
    c.closePath()
    c.fillStyle = color + '30'
    c.fill()
  }
  c.strokeStyle = color
  c.stroke()
}

function marker(c: Ink, at: Point, name: Target, active: boolean) {
  const x = at.x,
    y = at.y,
    shade = pinColors[name]
  if (active) {
    c.lineWidth = 3
    c.strokeStyle = '#080819'
    c.strokeRect(x - 17, y - 5, 34, 10)
    c.lineWidth = 2
    c.strokeStyle = shade
    c.strokeRect(x - 17, y - 5, 34, 10)
  }
  c.fillStyle = shade
  c.fillRect(x - 2, y, 4, 13)
  frame(c, x - 12, y + 11, 24, 24, active ? '#fff' : shade, active ? shade : '#0b0b1a', 2)
  text(c, String(targets.indexOf(name) + 1), x, y + 23, 17, active ? '#0b0b1a' : shade)
}

/** @brief 随每帧重算可见区域。试玩时隐藏编辑手柄，完成战斗后移除敌人路线。 */
export function drawPaths(c: Ink, w: World, map: Placement, selected?: Target) {
  if (w.dialogue || w.shop) return
  c.save()
  c.lineWidth = 2
  c.lineJoin = 'round'
  if (selected) {
    c.strokeStyle = '#edf0ff99'
    c.setLineDash([4, 6])
    const area = travelArea(map)
    c.strokeRect(area.x, area.y, area.w, area.h)
    c.setLineDash([])
  }
  const enemy = w.npcs.find((n) => n.id === 'stray')
  const agent = enemy && w.agent(enemy.id)
  if (enemy && agent) {
    const rule = enemy.patrol?.chase
    if (rule) {
      const color = canSee(agent, rule, w.hero, w.room) ? '#ff516b' : '#ffd667'
      trace(c, sightArea(agent, rule, w.room), color, true)
    }
    c.setLineDash([8, 6])
    trace(c, [map.rover, map.turn], pinColors.turn)
    c.setLineDash([])
    c.strokeStyle = pinColors.rover
    c.beginPath()
    c.arc(agent.x, agent.y, enemy.touch!, 0, Math.PI * 2)
    c.stroke()
  }
  trace(c, [w.hero, ...w.trail], pinColors.spawn)
  for (const p of [w.hero, ...w.followers]) {
    c.fillStyle = pinColors.spawn
    c.fillRect(Math.round(p.x) - 5, Math.round(p.y) - 2, 10, 4)
  }
  if (selected) {
    for (const k of markers(map)) if (k !== selected) marker(c, map[k], k, false)
    marker(c, map[selected], selected, true)
  }
  c.restore()
}
