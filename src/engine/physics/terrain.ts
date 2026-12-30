/** @file 将房间矩形转换成沿重力方向和切向的可达区间。坐标始终是角色的脚底中心。 */
import type { Point, Pull } from '../arena/model.ts'
import { objectBody } from '../world/body.ts'
import type { NPC, Rect, Room } from '../world/model.ts'
import { screen } from '../world/terrain.ts'

const eps = 1e-7

/** @brief 先横移再计算头顶和脚下的最近障碍。已有的一点重叠允许脱离，不把角色推出地图。 */
export function platformSpan(
  room: Room,
  origin: Point,
  end: Point,
  pull: Pull,
  height: number,
  npcs: readonly NPC[] = [],
) {
  const horizontal = pull === 'left' || pull === 'right'
  const positive = pull === 'right' || pull === 'down'
  const axis = horizontal ? 'x' : 'y',
    lateral = horizontal ? 'y' : 'x'
  const length = horizontal ? 'w' : 'h',
    width = horizontal ? 'h' : 'w'
  const foot = horizontal ? 7 : 3,
    radius = horizontal ? 3 : 7
  const head = Math.max(foot, height - foot)
  const forward = positive ? foot : head,
    reverse = positive ? head : foot
  const area = room.bounds ?? screen
  const start = origin[lateral]
  let side = Math.max(area[lateral], Math.min(area[lateral] + area[width], end[lateral]))
  let lo = area[axis],
    hi = lo + area[length]
  let extras: Rect[] | undefined
  for (const n of npcs) {
    if (n.passable || n.zone) continue
    extras ??= [...(room.solids ?? [])]
    extras.push(objectBody(n))
  }
  const solids = extras ?? room.solids ?? []
  for (const block of solids) {
    if (
      origin[axis] <= block[axis] - forward + eps ||
      origin[axis] >= block[axis] + block[length] + reverse - eps
    )
      continue
    const left = block[lateral] - radius,
      right = block[lateral] + block[width] + radius
    if (start <= left + eps) side = Math.min(side, left)
    if (start >= right - eps) side = Math.max(side, right)
  }
  for (const block of solids) {
    if (side <= block[lateral] - radius + eps || side >= block[lateral] + block[width] + radius - eps)
      continue
    const top = block[axis] - forward,
      bottom = block[axis] + block[length] + reverse
    if (origin[axis] <= top + eps) hi = Math.min(hi, top)
    else if (origin[axis] >= bottom - eps) lo = Math.max(lo, bottom)
  }
  return { side, lo, hi }
}
