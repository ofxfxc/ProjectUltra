/** @file 脱离足迹队列的行走指令。目标是地图逻辑坐标，返回时重新读取正在移动的队形。 */
import { validGait } from './gait.ts'
import type { World } from '../world.ts'
import type { Actor, Direction, Point, Room } from './model.ts'
import { inside, screen, walkable } from './terrain.ts'

/** @brief stay 留在原地，go 独自走向一点，return 追到此时的队形位置后接回足迹。 */
export type FollowerOrder =
  | { mode: 'stay'; facing?: Direction }
  | { mode: 'go'; target: Point; speed?: number; facing?: Direction }
  | { mode: 'return'; speed?: number }
/** @brief 队员的跟随、等候、移动、到达、归队或受阻状态。受阻者保留目标等待通路。 */
export type FollowerStatus = 'trail' | 'holding' | 'moving' | 'arrived' | 'returning' | 'blocked'
/** @brief 跟随者编号从 0 开始。监听器可替换 order 或取消本次指令。 */
export interface FollowerRequest {
  world: World
  index: number
  order: FollowerOrder
}
/** @brief 指令被接受或移动改变状态后的通知。actor 是这一刻的站位副本。 */
export interface FollowerChange extends FollowerRequest {
  from: FollowerStatus
  status: FollowerStatus
  actor: Readonly<Actor>
}
/** @brief 离队成员一次导航子步的位移和秒数，供脚步、动画或粒子读取。 */
export interface FollowerMove extends FollowerChange {
  dt: number
  dx: number
  dy: number
}
/** @brief 离队成员的房间快照。用队伍序号关联站位、行走目标与进度。 */
export interface FollowerSave {
  index: number
  actor: Actor
  order: FollowerOrder
  status: Exclude<FollowerStatus, 'trail'>
}

function facing(dir: Direction | undefined) {
  return dir === undefined || ['up', 'down', 'left', 'right'].includes(dir)
}
const position = (p: Point) => p && Number.isFinite(p.x) && Number.isFinite(p.y)
export function copyOrder(input: FollowerOrder, room: Room): FollowerOrder {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw TypeError('队员指令无效')
  const { mode } = input
  const dir = 'facing' in input ? input.facing : undefined
  if (!facing(dir)) throw RangeError('队员朝向无效')
  const look = dir ? { facing: dir } : {}
  if (mode === 'stay') return { mode, ...look }
  if (mode !== 'return' && mode !== 'go') throw TypeError('队员行动无效')
  const { speed } = input
  if (speed !== undefined && (!Number.isFinite(speed) || speed <= 0)) throw RangeError('队员速度无效')
  const pace = speed ? { speed } : {}
  if (mode === 'return') return { mode, ...pace }
  const { target } = input
  if (!position(target) || !inside(target, room.bounds ?? screen)) throw RangeError('队员目标越界')
  return { mode, ...pace, ...look, target: { x: target.x, y: target.y } }
}
export function initialStatus(order: FollowerOrder) {
  return order.mode === 'stay' ? 'holding' : order.mode === 'return' ? 'returning' : 'moving'
}

/** @brief 存档只记录实际离队的成员，重新构建导航后再求路径。 */
export function readFollower(saved: FollowerSave, room: Room, count: number): FollowerSave {
  const { index, actor, status } = saved
  if (!Number.isSafeInteger(index) || index < 0 || index >= count) throw RangeError('队员编号无效')
  if (
    !position(actor) ||
    !walkable(room, actor) ||
    !actor.dir ||
    !facing(actor.dir) ||
    !Number.isFinite(actor.walk) ||
    !validGait(actor) ||
    (actor.running !== undefined && typeof actor.running !== 'boolean')
  )
    throw RangeError('队员位置无效')
  const order = copyOrder(saved.order, room)
  if (
    status !== initialStatus(order) &&
    !(status === 'blocked' && order.mode !== 'stay') &&
    !(
      status === 'arrived' &&
      order.mode === 'go' &&
      actor.x === order.target.x &&
      actor.y === order.target.y
    )
  )
    throw RangeError('队员移动状态无效')
  const { x, y, dir, walk, running } = actor
  return {
    index,
    actor: { x, y, dir, walk, ...(running !== undefined ? { running } : {}) },
    status,
    order,
  }
}
