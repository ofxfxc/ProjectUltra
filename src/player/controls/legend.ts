/** @file 将设备和作者的临时键位反映到游戏文本。输入层不依赖 UI 或翻译。 */
import type { Input } from '../../engine/input.ts'
import type { I18n } from '../../engine/i18n.ts'
import type { TextFields } from '../../engine/fields.ts'
import { Lifetime } from '../../engine/events/lifetime.ts'
import {
  buttonActions,
  controlBindings,
  controlScheme,
  keyActions,
  type ControlScheme,
  type TouchLayout,
  type FaceLabels,
  type KeyAction,
} from './settings.ts'

const symbols = new Map(
  Object.entries({
    ArrowLeft: '←',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowRight: '→',
    Escape: 'Esc',
    Enter: '↵',
    NumpadEnter: '↵',
    Space: '␣',
    Backspace: '⌫',
    ShiftLeft: '⇧',
    ShiftRight: '⇧',
    BracketLeft: '[',
    BracketRight: ']',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Semicolon: ';',
    Minus: '-',
    Equal: '=',
    Quote: "'",
    Backquote: '`',
    Backslash: '\\',
  }),
)
const directions: Record<number, string> = {
  4: 'L1',
  5: 'R1',
  6: 'L2',
  7: 'R2',
  8: '−',
  9: 'Start',
  10: 'L3',
  11: 'R3',
  12: '↑',
  13: '↓',
  14: '←',
  15: '→',
}
// 触控按钮上的文字固定，不跟随键盘重新分配。
const touch: Partial<Record<KeyAction, string>> = {
  ok: 'Z',
  back: 'X',
  menu: 'C',
  pause: 'Ⅱ',
  up: '↑',
  left: '←',
  right: '→',
  down: '↓',
}

/** @brief 用物理位置生成短提示。返回值为纯文本，可传给排版变量。 */
export function keyLabel(code?: string): string {
  if (!code || !/^[A-Za-z0-9]{1,32}$/.test(code)) return '—'
  if (/^(?:Key[A-Z]|Digit[0-9])$/.test(code)) return code.slice(-1)
  return symbols.get(code) ?? code
}

/** @brief 按浏览器标准映射的前四键组织字形，顺序为下、右、左、上。 */
export function faceLabels(faces: FaceLabels): string {
  return faces === 'symbols' ? '×○□△' : faces
}

/** @brief W3C 标准手柄按键提示。字形只影响外观，不会自动交换确认和取消。 */
export function buttonLabel(index?: number, faces: FaceLabels = 'ABXY'): string {
  if (index === undefined || !Number.isInteger(index) || index < 0 || index > 63) return '—'
  if (index < 4) return faceLabels(faces)[index]
  return directions[index] ?? '#' + index
}

/** @brief 玩家偏好安装在优先级 -100。作者临时接管同一个按键后，提示按实际生效的位置更新。 */
export class PlayerControls {
  readonly input: Input
  private readonly scope = new Lifetime('player:controls')
  private readonly i18n: I18n
  private readonly write: (values: TextFields) => void
  private cancel?: () => void
  private current = controlScheme()
  private seen = -1
  private translated = -1

  constructor(input: Input, i18n: I18n) {
    this.input = input
    this.i18n = i18n
    this.write = i18n.bindFields(this.scope, -100)
    i18n.onLanguage(this.scope, () => this.refresh())
    this.refresh()
  }

  /** @brief 直接查询本帧触屏布局，不复制整份键位表。 */
  get touch(): TouchLayout {
    return this.current.touch ?? 'dpad'
  }

  /** @brief 玩家偏好的独立快照，不含临时覆盖。 */
  get scheme(): ControlScheme {
    return controlScheme(this.current)
  }

  /** @brief 严格校验整套设置再生效。临时覆盖与其他来源按住的键保持原状。 */
  configure(data: ControlScheme) {
    if (this.scope.disposed) throw Error('操作设置已卸载')
    const next = controlScheme(data)
    if (
      keyActions.some((a) => next.keys[a] !== this.current.keys[a]) ||
      buttonActions.some((a) => next.buttons[a] !== this.current.buttons[a])
    ) {
      const off = this.input.bindControls(controlBindings(next), -100)
      this.cancel?.()
      this.cancel = off
    }
    if (next.faces !== this.current.faces || next.touch !== this.current.touch) this.seen = -1
    this.current = next
    this.refresh()
  }

  /** @brief 对应本次操作来源的有效提示。自定义指令也能查询。 */
  label(action: string): string {
    if (this.input.device === 'gamepad')
      return buttonLabel(this.input.buttonFor(action), this.current.faces)
    if (this.input.device === 'touch' && Object.hasOwn(touch, action)) return touch[action as KeyAction]!
    return keyLabel(this.input.keyFor(action))
  }

  /** @brief Player 在逻辑步及绘制前自动刷新。单独使用时应在轮询输入后调用。 */
  refresh() {
    if (this.scope.disposed) return
    const { input, i18n } = this
    if (
      input.bindingVersion === this.seen &&
      (input.device === 'keyboard' || i18n.version === this.translated)
    )
      return
    const fields: Record<string, string> = {}
    for (const key of keyActions) fields['key.' + key] = this.label(key)
    // 键盘提示沿用原句的缺省词。方向区名称可以随翻译插件切换，损坏的词条不应影响其他键位。
    if (input.device !== 'keyboard') {
      const id = 'controls.move.' + (input.device === 'touch' ? this.touch : 'gamepad')
      const word = i18n.t(id)
      if (word !== id && word.trim() && !/[{}\r\n]/.test(word)) fields['key.move'] = word
    }
    this.write(fields)
    this.seen = input.bindingVersion
    this.translated = i18n.version
  }

  /** @brief 仅移除自己的输入层与文本层。 */
  dispose() {
    this.cancel?.()
    this.cancel = undefined
    this.scope.dispose()
  }
}
