/** @file 可替换的移动意图。控制器决定速度，原有的碰撞、跟随、巡逻和接触判定仍由世界负责。 */
import type { WorldInput } from './events.ts'
import type { Direction, Point } from './model.ts'
import type { World } from '../world.ts'
import { stride } from './trail.ts'

/** @brief 每秒像素。facing 省略时跟随运动方向。动画跑步标记独立于实际速度。 */
export interface Velocity {
  vx: number
  vy: number
  facing?: Direction
  running?: boolean
}

/** @brief 每个移动子步只发一次。一个外层步的第二个子步起 pressed 为空。 */
export interface Drive extends WorldInput {
  motion: Velocity
}

/** @brief 本次碰撞之前的位置，以及碰撞后实际走过的位移。 */
export interface Movement {
  world: World
  dt: number
  from: Point
  dx: number
  dy: number
}

/** @brief 将原始四向控制换算成归一化速度。保持默认 128 像素/秒，奔跑时为 210。 */
export function walking(held: ReadonlySet<string>): Velocity {
  const x = Number(held.has('right')) - Number(held.has('left'))
  const y = Number(held.has('down')) - Number(held.has('up'))
  const running = held.has('back')
  const speed = stride(running) / (Math.hypot(x, y) || 1)
  return { vx: x * speed, vy: y * speed, running }
}

export function drive(
  world: World,
  dt: number,
  held: ReadonlySet<string>,
  pressed: ReadonlySet<string>,
  base: Velocity,
): Velocity {
  const request: Drive = { world, dt, held, pressed, motion: { ...base } }
  const event = world.events.emit('world:drive', request, world.room.id)
  if (event.cancelled) return { vx: 0, vy: 0 }
  const v = request.motion
  if (
    !v ||
    ![v.vx, v.vy].every(Number.isFinite) ||
    Math.hypot(v.vx, v.vy) * dt > 4096 ||
    (v.facing !== undefined && !['up', 'down', 'left', 'right'].includes(v.facing)) ||
    (v.running !== undefined && typeof v.running !== 'boolean')
  ) {
    world.events.diagnostics.fault(
      'motion',
      'world:drive',
      new RangeError('移动指令无效或单步超过 4096 像素'),
      world.room.id,
      event.id,
    )
    return base
  }
  return v
}
