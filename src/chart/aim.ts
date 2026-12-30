/** @file 以当前战场取样发射坐标。预览引导线与实战使用同一组公式。 */
import type { Arena, Bullet, Box, Shot, Point } from '../engine/index.ts'
import type { Fire } from './model.ts'

export const radians = Math.PI / 180
/** @brief 触发一刻的母弹位置与行进方向。angle 使用弧度。 */
export interface Impact extends Point {
  id: number
  angle: number
}
export type Aim = { x: number; y: number; angle: number; mirror: boolean }

/** @brief 采用触发那一刻的数值。之后母弹即使反弹、被击破或离开，已经排队的动作也不会漂移。 */
export function pointOf(b: Bullet): Impact {
  return { id: b.id, x: b.x, y: b.y, angle: b.dx || b.dy ? Math.atan2(b.dy, b.dx) : b.angle }
}
export function origin(
  f: Fire,
  step: number,
  box: Box,
  soul: Point,
  contact?: Impact,
  mirror = false,
): Aim {
  const { left, right, top, bottom } = box
  const center = { x: (left + right) / 2, y: (top + bottom) / 2 }
  const anchor = f.anchor === 'soul' ? soul : f.anchor === 'contact' && contact ? contact : center
  const t = f.end && f.repeat > 1 ? step / (f.repeat - 1) : 0
  const dir = mirror ? -1 : 1
  const x = anchor.x + (dir * (right - left) * (f.x + ((f.end?.x ?? f.x) - f.x) * t - 50)) / 100
  const y = anchor.y + ((bottom - top) * (f.y + ((f.end?.y ?? f.y) - f.y) * t - 50)) / 100
  const aim = f.aim === 'soul' ? soul : f.aim === 'center' ? center : undefined
  const base = aim
    ? Math.atan2(aim.y - y, aim.x - x)
    : f.aim === 'heading' && contact
      ? contact.angle
      : mirror
        ? Math.PI
        : 0
  return { x, y, angle: base + dir * (f.angle + f.step * step) * radians, mirror }
}

/** @brief 普通扇形包含两端，整圆从给定角度开始，不在 360 度处重复第一颗。 */
export function direction(f: Fire, at: Aim, i: number) {
  if (f.count === 1) return at.angle
  const angle = f.spread === 360 ? (360 * i) / f.count : f.spread * (i / (f.count - 1) - 0.5)
  return at.angle + (at.mirror ? -1 : 1) * radians * angle
}

/** @brief 运动转向和图形旋转分离。矩形长轴与胶囊中心线都指向弹体的局部正 X 方向。 */
export function shotAt(a: Arena, f: Fire, at: Aim, i: number, power: number): Shot {
  const angle = direction(f, at, i)
  const sign = at.mirror ? -1 : 1
  const shot: Shot = {
    trace: 'chart/' + f.id,
    x: at.x,
    y: at.y,
    dx: Math.cos(angle) * f.speed,
    dy: Math.sin(angle) * f.speed,
    ax: f.ax * sign,
    ay: f.ay,
    angle: angle + sign * f.face * radians,
    spin: f.spin * radians * sign,
    turn: f.turn * radians * sign,
    radius: f.size / 2,
    damage: f.damage || power,
    lifetime: f.life / 1000,
    warning: f.warning / 1000,
    persistent: f.persistent,
    keepOutside: f.outside,
    rule: f.rule,
    kind: f.paint,
  }
  if (!f.graze) shot.graze = false
  if (f.shape === 'rect') shot.shape = { type: 'rect', width: f.length, height: f.size }
  if (f.shape === 'capsule') shot.shape = { type: 'capsule', length: f.length }
  if (f.rule === 'tp' && f.damage) shot.reward = f.damage
  if (f.rule === 'always' || f.rule === 'moving' || f.rule === 'still') {
    if (a.mode === 'shot') shot.durability = 1
    if (a.mode === 'dash') shot.dash = 'parry'
    if (a.mode === 'light') shot.exposure = 0.095
  }
  return shot
}
