/** @file 同伴路线试走。只在作者查看这个动作时求路径，不执行动作。 */
import type { Point } from '../../../engine/index.ts'
import type { Ink } from '../../../kit/index.ts'
import { travelLimits } from '../../project/placement.ts'
import type { ObservationFrame } from '../../project/logic/facts.ts'
import type { Session } from '../state.ts'
import { whole } from '../lens/geometry.ts'
import type { RuleBook } from './book.ts'

/** @brief 给物件预演坐标和当前模拟开关求路线。路径拐点与正式游戏共用。 */
function dotted(c: Ink, frame: ObservationFrame, to: Point, id: string) {
  const actor = frame.actors.get(id)
  const steps = !actor
    ? []
    : id.startsWith('$ally')
      ? frame.world.followerPath(actor, to)
      : frame.world.navigation.route(actor, to)
  c.save()
  if (actor && steps.length) {
    c.beginPath()
    c.moveTo(actor.x, actor.y)
    for (const p of steps) c.lineTo(p.x, p.y)
    c.lineCap = 'round'
    c.lineWidth = 7
    c.strokeStyle = '#08081d'
    c.stroke()
    c.lineWidth = 4
    c.setLineDash([7, 8])
    c.strokeStyle = '#a4ffe1'
    c.stroke()
    c.setLineDash([])
  }
  c.translate(to.x, to.y)
  c.beginPath()
  c.moveTo(0, -13)
  c.lineTo(13, 0)
  c.lineTo(0, 13)
  c.lineTo(-13, 0)
  c.closePath()
  c.lineWidth = 4
  c.strokeStyle = '#090a1b'
  c.fillStyle = steps.length ? '#fcdf70' : '#ff6987'
  c.fill()
  c.stroke()
  if (steps.length) {
    c.fillStyle = '#090a1b'
    c.fillRect(-2, -2, 4, 4)
  } else {
    c.beginPath()
    c.moveTo(-4, -4)
    c.lineTo(4, 4)
    c.moveTo(4, -4)
    c.lineTo(-4, 4)
    c.lineWidth = 3
    c.stroke()
  }
  c.restore()
  return !!steps.length
}

export function destination(s: Session, b: RuleBook) {
  const limits = travelLimits(s.page.map)
  let index = -1
  function point() {
    const action = b.rule?.actions[index]
    if (action?.type === 'depart' || action?.type === 'go') return action
    index = -1
  }
  return {
    select(i = -1) {
      index = i
    },
    point,
    move(p: Point) {
      if (!point()) return false
      const x = whole(p.x, limits.x),
        y = whole(p.y, limits.y)
      b.edit((r) => Object.assign(r.actions[index], { x, y }), 'dest-' + index)
      return true
    },
    draw(c: Ink, frame: ObservationFrame) {
      const target = point()
      if (!target) return
      return dotted(c, frame, target, target.type === 'go' ? target.actor : '$ally' + (target.ally ?? 1))
    },
    pressed(i: number) {
      return i === index
    },
  }
}
