/** @file 按物理键叠加操作映射。玩家偏好和剧情临时规则各自持有一层。 */

/** @brief 只覆盖列出的物理位置。null 暂时屏蔽该位置，不会屏蔽同一动作的其他来源。 */
export interface InputBindings {
  /** @brief KeyboardEvent.code，如 KeyZ。不使用随输入法变化的字符。 */
  readonly keys?: Readonly<Record<string, string | null>>
  /** @brief W3C 标准映射手柄的按钮下标，支持 0 到 63。 */
  readonly buttons?: Readonly<Record<number, string | null>>
}

/** @brief 最近一次有效的实体或触控操作来源。脚本发出的动作不改变玩家的输入提示。 */
export type InputDevice = 'keyboard' | 'gamepad' | 'touch'

/** @brief 按下沿的物理位置，无输入字符、硬件标识或时间信息。未绑定的位置没有 action。 */
export type InputStroke =
  | { readonly device: 'keyboard'; readonly code: string; readonly action?: string }
  | { readonly device: 'gamepad'; readonly button: number; readonly action?: string }

/** @brief 标准键位。按同一操作的默认提示优先级排列。 */
export const defaultKeys: Readonly<Record<string, string>> = Object.freeze({
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyZ: 'ok',
  Enter: 'ok',
  NumpadEnter: 'ok',
  Space: 'ok',
  KeyX: 'back',
  Backspace: 'back',
  Escape: 'pause',
  KeyP: 'pause',
  KeyC: 'menu',
  ShiftLeft: 'back',
  ShiftRight: 'back',
  BracketLeft: 'previous',
  BracketRight: 'next',
  KeyM: 'mute',
  KeyV: 'view',
})

/** @brief 标准手柄按钮。左右摇杆与按钮分开，改变十字键不会改变摇杆。 */
export const defaultButtons: Readonly<Record<number, string>> = Object.freeze({
  0: 'ok',
  1: 'back',
  2: 'menu',
  3: 'menu',
  4: 'previous',
  5: 'next',
  9: 'pause',
  12: 'up',
  13: 'down',
  14: 'left',
  15: 'right',
})

export const buttonLimit = 64
type Pair<K> = [K, string | null]
interface Layer {
  keys: Pair<string>[]
  buttons: Pair<number>[]
  priority: number
}
function checked(action: string | null) {
  if (action !== null && (typeof action !== 'string' || !action.trim()))
    throw TypeError('操作名为空或无效')
  return action
}
function entries<T extends string | number>(
  map: InputBindings['keys'] | InputBindings['buttons'],
  parse: (key: string) => T,
): Pair<T>[] {
  if (map === undefined) return []
  if (!map || typeof map !== 'object' || Array.isArray(map)) throw TypeError('无效的输入映射')
  return Object.entries(map).map(([key, value]) => [parse(key), checked(value)])
}
function read(m: InputBindings, priority: number): Layer {
  if (!Number.isFinite(priority)) throw new RangeError('无效的输入优先级')
  return {
    priority,
    keys: entries(m.keys, (key) => {
      if (!key || key.includes(':') || !key.trim()) throw TypeError('无效的物理键')
      return key
    }),
    buttons: entries(m.buttons, (key) => {
      const n = Number(key)
      if (!Number.isInteger(n) || n < 0 || n >= buttonLimit || String(n) !== key)
        throw RangeError('无效的手柄按钮')
      return n
    }),
  }
}
const base = read({ keys: defaultKeys, buttons: defaultButtons }, 0)
function resolve<K>(layers: Layer[], part: (layer: Layer) => Pair<K>[]) {
  const resolved = new Map<K, string | null>()
  // 从高到低取首个声明，使界面与实际操作遵守同样的遮蔽规则。
  for (const layer of [...layers, base])
    for (const [key, action] of part(layer)) if (!resolved.has(key)) resolved.set(key, action)
  return resolved
}

function first<K>(map: Map<K, string | null>, action: string) {
  for (const [key, value] of map) if (value === action) return key
}
function changed<K>(
  prior: Map<K, string | null>,
  after: Map<K, string | null>,
  release: (id: K) => void,
) {
  for (const [id, action] of prior) if (action && after.get(id) !== action) release(id)
}

/** @brief 每份映射在安装时复制。按优先级和逆安装顺序查找，变更时只释放真正换过动作的位置。 */
export class BindingLayers {
  private readonly layers: Layer[] = []
  private keys = resolve(this.layers, (l) => l.keys)
  private buttons = resolve(this.layers, (l) => l.buttons)
  private readonly release: (code: string) => void
  constructor(release: (code: string) => void) {
    this.release = release
  }
  key(code: string) {
    return this.keys.get(code) ?? undefined
  }
  button(index: number) {
    return this.buttons.get(index) ?? undefined
  }
  codeFor(action: string) {
    return first(this.keys, action)
  }
  buttonFor(action: string) {
    return first(this.buttons, action)
  }
  version = 0
  private refresh() {
    this.version++
    const keys = resolve(this.layers, (l) => l.keys)
    const buttons = resolve(this.layers, (l) => l.buttons)
    changed(this.keys, keys, this.release)
    changed(this.buttons, buttons, (i) => this.release('pad:' + i))
    this.keys = keys
    this.buttons = buttons
  }
  install(bindings: InputBindings, priority: number) {
    const layer = read(bindings, priority)
    this.layers.unshift(layer)
    this.layers.sort((a, b) => b.priority - a.priority)
    this.refresh()
    return () => {
      const at = this.layers.indexOf(layer)
      if (at < 0) return
      this.layers.splice(at, 1)
      this.refresh()
    }
  }
  reset() {
    this.layers.length = 0
    this.refresh()
  }
}
