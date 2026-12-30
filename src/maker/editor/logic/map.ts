/** @file 在事件预演的临时房间上标记条件范围。角度、墙体裁剪与游戏共用。 */
import { sightArea, type Subject } from '../../../engine/index.ts'
import type { ObservationFrame } from '../../project/logic/facts.ts'
import type { Fact } from '../../project/logic/model.ts'
import { facings } from '../../project/route.ts'

type Context = CanvasRenderingContext2D
function mark(c: Context, actor: Subject, color: string) {
  c.save()
  c.translate(actor.x, actor.y)
  c.rotate((facings.indexOf(actor.dir) * Math.PI) / 2)
  c.beginPath()
  c.moveTo(0, -18)
  c.lineTo(-11, 10)
  c.lineTo(0, 6)
  c.lineTo(11, 10)
  c.closePath()
  c.lineJoin = 'round'
  c.lineWidth = 8
  c.strokeStyle = '#090616'
  c.stroke()
  c.fillStyle = color
  c.fill()
  c.restore()
}

/** @brief 没有参与当前判断的站位用小点表示。黄色为选中站位，白色为对方。 */
export function layer(
  c: Context,
  image: HTMLCanvasElement,
  frame: ObservationFrame,
  item: Fact | undefined,
  actor: string,
  editing: boolean,
) {
  c.save()
  c.drawImage(image, 0, 0)
  c.fillStyle = '#09061d4d'
  c.fillRect(0, 0, 768, 432)
  if (editing) {
    c.fillStyle = '#eeeef127'
    for (let x = 24; x < 768; x += 24) c.fillRect(x, 0, 1, 432)
    for (let y = 24; y < 432; y += 24) c.fillRect(0, y, 768, 1)
  }
  const a = item && 'actor' in item ? frame.actors.get(item.actor) : undefined
  const other = item && 'other' in item ? frame.actors.get(item.other) : undefined
  c.beginPath()
  if (item?.type === 'area') {
    const { x, y, w, h } = item.box
    c.rect(x, y, w, h)
  } else if (item?.type === 'sight' && a) {
    const points = sightArea(
      { ...a, state: 'patrol' },
      { radius: item.radius, fov: item.angle },
      frame.world.room,
    )
    for (const p of points) c.lineTo(p.x, p.y)
    c.closePath()
  } else if (item?.type === 'distance' && a) {
    c.arc(a.x, a.y, item.radius, 0, Math.PI * 2)
  } else if (item?.type === 'tile' && a) {
    c.rect(Math.floor(a.x / 24) * 24, Math.floor(a.y / 24) * 24, 24, 24)
  }
  c.fillStyle = '#55f7da42'
  c.strokeStyle = '#79ffe2'
  c.lineWidth = 4
  c.fill()
  c.stroke()
  if (a && other) {
    c.beginPath()
    c.moveTo(a.x, a.y)
    c.lineTo(other.x, other.y)
    c.setLineDash([8, 6])
    c.lineWidth = 3
    c.strokeStyle = '#fff8d7'
    c.stroke()
    c.setLineDash([])
  }
  for (const p of frame.actors.values()) {
    if (p.id === actor || p === a || p === other) continue
    c.fillStyle = '#0c0b1a'
    c.fillRect(p.x - 5, p.y - 5, 10, 10)
    c.fillStyle = '#f4edff'
    c.fillRect(p.x - 3, p.y - 3, 6, 6)
  }
  if (a && a.id !== actor) mark(c, a, '#81f7de')
  if (other && other.id !== actor) mark(c, other, '#fffaff')
  const test = frame.actors.get(actor)
  if (test) mark(c, test, '#ffda50')
  c.restore()
}
