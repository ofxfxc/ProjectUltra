/** @file 调试图层不修改任何碰撞判定。坐标以画布内的逻辑像素为准。 */
import {
  canSee,
  npcContactRadius,
  interactionPoint,
  objectBody,
  cursorPoint,
  sightArea,
  type World,
  type Encounter,
  type Point,
  type Rect,
} from '../engine/index.ts'
import { type Ink } from './paint.ts'

function finish(c: Ink, color: string, fill = true) {
  c.strokeStyle = color
  if (fill) {
    c.fillStyle = color + '2b'
    c.fill()
  }
  c.stroke()
}
function ring(c: Ink, p: Point, r: number, color: string) {
  c.beginPath()
  c.arc(p.x, p.y, r, 0, Math.PI * 2)
  finish(c, color)
}
function rect(c: Ink, r: Rect, color: string, fill = true) {
  c.beginPath()
  c.rect(r.x + 0.5, r.y + 0.5, r.w, r.h)
  finish(c, color, fill)
}
function path(c: Ink, points: readonly Point[], color: string, close = false) {
  if (!points.length) return
  c.beginPath()
  c.moveTo(points[0].x, points[0].y)
  for (const p of points.slice(1)) c.lineTo(p.x, p.y)
  if (close) c.closePath()
  finish(c, color, close)
}

/** @brief 显示实际巡逻视野、接触圈、脚底、队列足迹、通道和剧情触发区。 */
export function drawFieldGeometry(c: Ink, w: World, camera: Point = { x: 0, y: 0 }) {
  c.save()
  c.lineWidth = 1
  c.translate(-camera.x, -camera.y)
  const room = w.room
  if (room.bounds) rect(c, room.bounds, '#d5b2ff', false)
  for (const wall of room.solids ?? []) rect(c, wall, '#ff696f')
  for (const exit of room.exits ?? []) rect(c, exit, w.allows(exit) ? '#4dffbe' : '#ce98ff')
  c.font = '14px monospace'
  c.textBaseline = 'bottom'
  c.textAlign = 'center'
  const focus = w.focus
  const nearby = focus?.npc.id
  for (const n of w.npcs) {
    const a = w.agent(n.id)
    const chase = n.patrol?.chase
    const plan = a?.journey?.plan
    const r = npcContactRadius(n, plan?.contact)
    if (n.zone) rect(c, n.zone, '#ffdd50')
    else {
      if (a && chase) {
        const seen = canSee(a, chase, w.hero, room)
        const shade = seen ? '#ff5e79' : '#ffc952'
        path(c, sightArea(a, chase, room), shade, true)
        if (a.lastSeen) path(c, [a, a.lastSeen], '#ff86ae')
      }
      const route = n.patrol?.waypoints
      const home = room.npcs?.find((src) => src.id === n.id)
      if (plan?.mode === 'path' && a?.journey) {
        const aim = plan.points[a.journey.index]
        c.setLineDash([4, 4])
        path(c, plan.points, '#c6abff', plan.finish === 'loop')
        c.setLineDash([])
        if (aim) {
          path(c, [a, aim], '#fff8c9')
          ring(c, aim, 4, '#c6abff')
        }
      } else if (!plan && home && route?.length) {
        c.setLineDash([3, 5])
        path(c, [home, ...route, home], '#fffb80')
        c.setLineDash([])
      }
      const center = interactionPoint(n)
      if (n.useOffset) {
        path(c, [n, center], '#4dffbe')
        ring(c, center, 3, '#4dffbe')
      }
      if (r) ring(c, center, r, '#fdec46')
      if (!n.passable) {
        const b = objectBody(n)
        rect(c, { x: b.x - 7, y: b.y - 3, w: b.w + 14, h: b.h + 6 }, '#fb8f7a')
      }
    }
    const label = n.id + (a ? ' · ' + a.state : '') + (plan ? ' · ' + w.npcStatus(n.id) : '')
    c.lineWidth = 3
    c.strokeStyle = '#000'
    c.strokeText(label, n.x, n.y - 36)
    c.lineWidth = 1
    c.fillStyle = nearby === n.id ? '#96ffc7' : '#fff'
    c.fillText(label, n.x, n.y - 36)
  }
  path(c, [w.hero, ...w.trail], '#77fcff')
  ring(c, w.hero, focus?.rules.reach ?? 68, '#48dadb')
  for (const p of [w.hero, ...w.followers]) rect(c, { x: p.x - 7, y: p.y - 3, w: 14, h: 6 }, '#2ffefd')
  c.restore()
}

/** @brief 指令按钮与心形光标判定半径。黄色表示预警，红色表示可造成伤害。 */
export function drawMenuGeometry(c: Ink, b: Encounter) {
  c.save()
  c.lineWidth = 1
  for (const slot of b.buttons) {
    rect(c, slot, '#31ebe0', false)
    if (slot.index === b.cursor) ring(c, cursorPoint(slot), 4, '#fff459')
  }
  for (const h of b.menu.hazards ?? []) ring(c, h, h.radius, h.warning ? '#fff459' : '#ff2749')
  c.restore()
}
