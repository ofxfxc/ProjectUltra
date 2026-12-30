/** @file 在全图上叠加视口、条件范围、拍摄中心与试站位。仅取景器使用。 */
import type { Point, Projection } from '../../../engine/index.ts'
import type { Shot } from '../../project/lens/model.ts'
import type { Ink } from '../../../kit/index.ts'

export function guides(c: Ink, { pose }: Projection) {
  c.save()
  c.beginPath()
  for (let n = 1; n <= 2; n++) {
    c.moveTo(n * 256 + 0.5, 0)
    c.lineTo(n * 256 + 0.5, 432)
    c.moveTo(0, n * 144 + 0.5)
    c.lineTo(768, n * 144 + 0.5)
  }
  c.lineWidth = 1
  c.strokeStyle = '#ffffff80'
  c.stroke()
  c.strokeRect(32.5, 18.5, 703, 395)
  const { cx, cy } = pose
  c.fillStyle = '#060510'
  c.fillRect(cx - 9, cy - 2, 18, 4)
  c.fillRect(cx - 2, cy - 9, 4, 18)
  c.fillStyle = '#7ffff0'
  c.fillRect(cx - 8, cy - 1, 16, 2)
  c.fillRect(cx - 1, cy - 8, 2, 16)
  c.restore()
}

/** @brief 先用镜头近面与屏幕边界裁剪，视点离开地面时仍能显示可见区域。 */
export function drawPlan(
  c: Ink,
  camera: Projection,
  s: Shot,
  leader: Point,
  aim: { goal: Point; to: Point },
) {
  const quad = [
    { x: 0, y: 0 },
    { x: 768, y: 0 },
    { x: 768, y: 432 },
    { x: 0, y: 432 },
  ]
  const feet = camera.polygon(quad, { x: 0, y: 0, w: 768, h: 432 }).map((p) => camera.unproject(p))
  c.save()
  c.fillStyle = '#05061377'
  c.fillRect(0, 0, 768, 432)
  c.lineWidth = 4
  if (feet.length >= 3) {
    c.beginPath()
    for (const p of feet) if (p) c.lineTo(p.x, p.y)
    c.closePath()
    c.strokeStyle = '#7ffff0'
    c.fillStyle = '#89fff73a'
    c.fill()
    c.stroke()
  }
  if (s.zone) {
    const { x, y, w, h } = s.zone
    c.fillStyle = '#ff699649'
    c.fillRect(x, y, w, h)
    c.strokeStyle = '#ff8ba8'
    c.strokeRect(x, y, w, h)
  }
  c.beginPath()
  c.moveTo(s.x - 20, s.y)
  c.lineTo(s.x + 20, s.y)
  c.moveTo(s.x, s.y - 20)
  c.lineTo(s.x, s.y + 20)
  c.lineWidth = 9
  c.strokeStyle = '#030813'
  c.stroke()
  c.lineWidth = 5
  c.strokeStyle = '#6df4e0'
  c.stroke()
  c.beginPath()
  if (s.follow && s.track) {
    const { marginX: w, marginY: h } = s.track
    const { goal, to } = aim
    c.save()
    c.strokeStyle = '#ffc850'
    if (w || h) {
      c.setLineDash([13, 8])
      c.lineWidth = 4
      c.strokeRect(goal.x - w, goal.y - h, 2 * w, 2 * h)
    }
    c.setLineDash([])
    c.lineWidth = 6
    c.strokeRect(to.x - 14, to.y - 14, 28, 28)
    c.restore()
  }
  c.arc(leader.x, leader.y, 11, 0, Math.PI * 2)
  c.strokeStyle = '#0c0920'
  c.stroke()
  c.fillStyle = '#ffdf61'
  c.fill()
  c.restore()
}
