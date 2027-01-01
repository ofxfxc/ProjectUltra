/** @file 只接收玩家单页的游戏控制。录制、网页回放与 Chromium 验收使用相同的键位。 */
import { keys, type Key } from './plan.ts'

const special: Partial<Record<Key, string>> = {
  Up: 'ArrowUp',
  Down: 'ArrowDown',
  Left: 'ArrowLeft',
  Right: 'ArrowRight',
  Esc: 'Escape',
  Shift: 'ShiftLeft',
  '[': 'BracketLeft',
  ']': 'BracketRight',
}
export const physicalCode = (k: Key) => special[k] ?? (k.length === 1 ? 'Key' + k : k)
const inputs = new Map(keys.map((k) => [physicalCode(k), k]))
for (const [code, k] of Object.entries({
  KeyW: 'Up',
  KeyS: 'Down',
  KeyA: 'Left',
  KeyD: 'Right',
  ShiftRight: 'Shift',
  Backspace: 'X',
  NumpadEnter: 'Enter',
} as const))
  inputs.set(code, k)

/** @brief 限定游戏键位，忽略输入法、快捷键和表单输入。调用方负责处理目标元素。 */
export function gameKey(
  event: Pick<KeyboardEvent, 'code' | 'isComposing' | 'ctrlKey' | 'altKey' | 'metaKey'>,
) {
  if (!event.isComposing && !event.ctrlKey && !event.altKey && !event.metaKey)
    return inputs.get(event.code)
}

export interface Chord {
  /** @brief 当前步内按住的全部游戏键。 */
  keys?: Key[]
  /** @brief 从上一帧保持的键。 */
  carry?: Key[]
}

/** @brief 组合触屏与键盘。即便抬手发生在绘制之间，短按也至少持续一帧。 */
export class Controls {
  private sources = new Map<string, Key>()
  private down = new Set<Key>()
  private newKeys = new Set<Key>()
  private previous = new Set<Key>()
  press(id: string, key: Key) {
    if (this.sources.get(id) === key) return
    this.release(id)
    if (!this.down.has(key)) this.newKeys.add(key)
    this.sources.set(id, key)
    this.down.add(key)
  }
  release(id: string) {
    const key = this.sources.get(id)
    if (!key) return
    this.sources.delete(id)
    if (![...this.sources.values()].includes(key)) this.down.delete(key)
  }
  clear() {
    this.sources.clear()
    this.down.clear()
    this.newKeys.clear()
    this.previous.clear()
  }
  /** @brief 按首次按下顺序采样。重按相同按键会产生新的按下沿。 */
  sample(): Chord {
    const active = new Set([...[...this.down].filter((k) => !this.newKeys.has(k)), ...this.newKeys])
    const carry = [...active].filter((k) => this.previous.has(k) && !this.newKeys.has(k))
    this.newKeys.clear()
    this.previous = active
    return { ...(active.size ? { keys: [...active] } : {}), ...(carry.length ? { carry } : {}) }
  }
}
