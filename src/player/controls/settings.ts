/** @file 发行版可保存的主键位。箭头、Enter、空格、Esc、退格和标准手柄 Start 始终留作备用。 */
import type { InputBindings } from '../../engine/bindings.ts'

const keys = {
  ok: 'KeyZ',
  back: 'KeyX',
  menu: 'KeyC',
  pause: 'KeyP',
  up: 'KeyW',
  left: 'KeyA',
  down: 'KeyS',
  right: 'KeyD',
  previous: 'BracketLeft',
  next: 'BracketRight',
  view: 'KeyV',
  mute: 'KeyM',
}
const buttons = { ok: 0, back: 1, menu: 2, previous: 4, next: 5 }

/** @brief 手柄下、右、左、上四个位置的提示字形。与游戏操作的分配无关。 */
export type FaceLabels = 'ABXY' | 'BAYX' | 'symbols'
/** @brief 键盘可调整的首选位置。 */
export type KeyAction = keyof typeof keys
/** @brief 允许用面键、肩键或扳机操作的常用指令。 */
export type ButtonAction = keyof typeof buttons
/** @brief 屏幕方向控制。与实体手柄的左右摇杆、方向键和按键映射独立。 */
export type TouchLayout = 'dpad' | 'joystick'
/** @brief 兼容没有选择触屏布局的旧记录。损坏的布局字段不影响其余按键。 */
export function touchLayout(value: unknown): TouchLayout {
  return value === 'joystick' ? 'joystick' : 'dpad'
}
/** @brief 完整键位快照。不包含设备名、文本输入或玩家进度。 */
export interface ControlScheme {
  readonly keys: Readonly<Record<KeyAction, string>>
  readonly buttons: Readonly<Record<ButtonAction, number>>
  readonly faces: FaceLabels
  readonly touch?: TouchLayout
}
/** @brief 首选键盘动作，顺序与默认设置页一致。 */
export const keyActions = Object.freeze(Object.keys(keys) as KeyAction[])
/** @brief 手柄设置页允许交换的操作。 */
export const buttonActions = Object.freeze(Object.keys(buttons) as ButtonAction[])
export const styles: readonly FaceLabels[] = Object.freeze(['ABXY', 'BAYX', 'symbols'])

/** @brief 返回独立的默认配置。传入外部数据时验证版本内的全部位置，不接受缺项或重复绑定。 */
export function controlScheme(data: unknown = { keys, buttons, faces: 'ABXY' }): ControlScheme {
  if (!data || typeof data !== 'object') throw TypeError('缺少操作设置')
  const x = data as ControlScheme
  if (!styles.includes(x.faces)) throw RangeError('未知的按键字形')
  return {
    keys: read(x.keys, keyActions, keyboardPosition),
    buttons: read(x.buttons, buttonActions, buttonPosition),
    faces: x.faces,
    touch: touchLayout(x.touch),
  }
}

function read<K extends string, T>(
  value: Readonly<Record<K, T>>,
  actions: readonly K[],
  allowed: (v: unknown) => boolean,
) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('缺少操作映射')
  const seen = new Set<T>()
  const result = {} as Record<K, T>
  for (const a of actions) {
    const v = value[a]
    if (!Object.hasOwn(value, a) || !allowed(v) || seen.has(v))
      throw RangeError('无效或重复的操作位置 ' + a)
    result[a] = v
    seen.add(v)
  }
  return result
}
export function keyboardPosition(code: unknown): code is string {
  return typeof code === 'string' && /^(?:Key[A-Z]|Digit[0-9]|BracketLeft|BracketRight)$/.test(code)
}
export function buttonPosition(index: unknown): index is number {
  return typeof index === 'number' && Number.isInteger(index) && index >= 0 && index <= 7
}
function swap<K extends string, T>(current: Readonly<Record<K, T>>, name: K, next: T) {
  if (!Object.hasOwn(current, name)) throw RangeError('未知操作')
  const target: Record<K, T> = { ...current }
  for (const k of Object.keys(target) as K[]) if (target[k] === next) target[k] = current[name]
  target[name] = next
  return target
}

/** @brief 改一个键。已占用时互换两个位置，原配置不变。 */
export function assignKey(c: ControlScheme, action: KeyAction, code: string): ControlScheme {
  return controlScheme({ ...c, keys: swap(c.keys, action, code) })
}
/** @brief 换到指定的手柄按钮，冲突时保留双方的操作入口。 */
export function assignButton(c: ControlScheme, action: ButtonAction, button: number): ControlScheme {
  return controlScheme({ ...c, buttons: swap(c.buttons, action, button) })
}

/** @brief 只向输入设备提交实际改变的位置，不抢占项目和战斗安装的临时键位。 */
export function controlBindings(scheme: ControlScheme): InputBindings {
  const c = controlScheme(scheme)
  const moved = keyActions.filter((a) => c.keys[a] !== keys[a])
  const assigned = buttonActions.filter((a) => c.buttons[a] !== buttons[a])
  const k: Record<string, string | null> = {}
  const b: Record<number, string | null> = {}
  for (const a of moved) k[keys[a]] = null
  for (const a of moved) k[c.keys[a]] = a
  for (const a of assigned) b[buttons[a]] = null
  for (const a of assigned) b[c.buttons[a]] = a
  return { keys: k, buttons: b }
}
