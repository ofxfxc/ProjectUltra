/** @file 纯输入规则。用于手柄、键盘和触摸面板的方向判定与菜单连发。 */

import { defaultButtons } from './bindings.ts'

/** @brief Gamepad API 的最小只读子集，方便发布前用录制输入复测。 */
export type PadSample = Pick<Gamepad, 'mapping' | 'connected' | 'axes' | 'buttons'>

const buttons = Object.entries(defaultButtons).map(([n, action]) => [Number(n), action] as const)
const directions = ['left', 'right', 'up', 'down'] as const

function tilt(pad: PadSample, j: number, active: boolean) {
  const axis = pad.axes[j >> 1] * (j % 2 ? 1 : -1)
  return Number.isFinite(axis) && axis >= (active ? 0.34 : 0.54)
}

/** @internal 以四位记录一个手柄左摇杆各方向的回差。 */
export function stick(pad: PadSample, prior: number, output: Set<number | string>) {
  let mask = 0
  for (let j = 0; j < 4; j++)
    if (tilt(pad, j, !!(prior & (1 << j)))) {
      mask |= 1 << j
      output.add(directions[j])
    }
  return mask
}

/** @brief 标准手柄的左摇杆有回差，约半程按下、回到三分之一时松开，避免死区抖动。 */
export function gamepadActions(pads: ArrayLike<PadSample | null>, prior: ReadonlySet<string>) {
  const output = new Set<string>()
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i]
    if (!pad?.connected || pad.mapping !== 'standard') continue
    for (const [key, action] of buttons) if (pad.buttons[key]?.pressed) output.add(action)
    for (let j = 0; j < 4; j++) {
      const key = directions[j]
      if (tilt(pad, j, prior.has(key))) output.add(key)
    }
  }
  return output
}

/** @brief 将触摸方向盘中的相对位置转为方向，支持滑动转向、对角线及中心死区。 */
export function padDirection(x: number, y: number) {
  const scale = Math.max(Math.abs(x), Math.abs(y))
  const threshold = Math.max(0.24, scale * 0.42)
  return {
    x: x < -threshold ? 'left' : x > threshold ? 'right' : undefined,
    y: y < -threshold ? 'up' : y > threshold ? 'down' : undefined,
  }
}

/** @brief 仅菜单导航使用固定时间的方向连发。操作键始终保留物理按下沿。 */
export class MenuRepeat {
  private next = new Map<string, number>()
  clear() {
    this.next.clear()
  }
  step(dt: number, held: ReadonlySet<string>, pressed: Set<string>) {
    for (const action of directions) {
      if (!held.has(action)) {
        this.next.delete(action)
        continue
      }
      const until = (pressed.has(action) ? 0.35 : (this.next.get(action) ?? 0.35)) - dt
      if (until <= 1e-9) {
        pressed.add(action)
        this.next.set(action, Math.max(0.01, until + 0.108))
      } else this.next.set(action, until)
    }
  }
}
