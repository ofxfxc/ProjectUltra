/** @file 复用普通标题页面。实体按键只在确认某个操作后进入采集窗口。 */
import type {
  PanelStack,
  GameScope,
  Panel,
  PanelEntry,
  CustomPage,
  InputStroke,
} from '../../engine/index.ts'
import { titlePages as pages } from '../title/pages.ts'
import type { StoryProfile } from '../title/profile.ts'
import { buttonLabel, keyLabel, faceLabels, type PlayerControls } from './legend.ts'
import {
  keyActions,
  buttonActions,
  styles,
  keyboardPosition,
  buttonPosition,
  assignKey,
  assignButton,
  controlScheme,
  type ControlScheme,
  type TouchLayout,
  type ButtonAction,
  type KeyAction,
} from './settings.ts'

type Binding = { device: 'keyboard'; action: KeyAction } | { device: 'gamepad'; action: ButtonAction }
type Listen = Binding & { scope: GameScope; id: string }
/** @brief 改键页通知。只传操作名和来源，不传物理按键。 */
export type ControlChange =
  | Binding
  | { device: 'faces' | 'defaults' }
  | { device: 'touch'; layout: TouchLayout }
/** @brief 标题页的键位请求和完成事件。请求可以取消，完成时额外携带 remembered。 */
export const controlEvents = {
  before: 'user:controls/before',
  after: 'user:controls/after',
} as const
function id(b: Binding) {
  return b.device + '/' + b.action
}

/** @brief 标题页的操作设置子树。构建页面时只读快照，所有入口均通过 panel:before。 */
export class ControlPages {
  private capture?: Listen
  private readonly stack: PanelStack
  private readonly owner: GameScope
  private readonly profile: StoryProfile
  private readonly controls: PlayerControls
  constructor(stack: PanelStack, owner: GameScope, profile: StoryProfile, controls: PlayerControls) {
    this.stack = stack
    this.owner = owner
    this.profile = profile
    this.controls = controls
  }
  get listening() {
    return !!this.capture
  }
  cancel() {
    if (!this.capture) return false
    this.capture.scope.dispose()
    this.stack.notice('@controls.stopped')
    return true
  }
  private save(next: ControlScheme, change: ControlChange, swapped = false) {
    const page = this.stack.page
    const action = 'action' in change ? id(change) : change.device
    const ok = this.owner.request(
      controlEvents.before,
      Object.freeze({ ...change }),
      () => {
        if (this.stack.page !== page) return false
        this.controls.configure(next)
        const remembered = this.profile.setControls(next)
        this.stack.notice(
          !remembered ? '@title.memory' : swapped ? '@controls.swapped' : '@controls.applied',
        )
        this.owner.emit(controlEvents.after, Object.freeze({ ...change, remembered }), action)
        return true
      },
      action,
    )
    if (!ok && this.stack.page === page) this.stack.notice('@controls.stopped')
  }
  private listen(b: Binding) {
    this.cancel()
    const scope = this.owner.fork()
    const selection: Listen = { ...b, scope, id: id(b) }
    this.capture = selection
    scope.own(() => {
      if (this.capture === selection) this.capture = undefined
    })
    scope.on('panel:close', (e) => {
      if (e.data.page === pages[b.device]) scope.dispose()
    })
    scope.on('panel:focus', (e) => {
      if (e.data.page === pages[b.device] && e.data.entry.key !== selection.id) scope.dispose()
    })
    this.stack.notice(b.device === 'keyboard' ? '@controls.pressKey' : '@controls.pressPad')
    this.controls.input.interceptStroke(scope, (stroke) => {
      try {
        const panel = this.stack.view()
        const row = panel?.items[panel.index]
        // 插件可能移走、禁用或替换命令。等待期间从不把这次操作送给相邻项。
        if (panel?.page !== pages[b.device] || row?.key !== selection.id || row.disabled) {
          this.cancel()
          return true
        }
        return this.take(b, stroke)
      } catch (error) {
        scope.dispose()
        this.stack.notice('@bag.error')
        throw error
      }
    })
  }
  private take(b: Binding, s: InputStroke) {
    const cancel =
      s.device === 'keyboard' ? s.code === 'Escape' || s.code === 'Backspace' : s.button === 9
    if (cancel || (s.device !== b.device && s.action === 'back')) return this.cancel()
    if (s.device === 'keyboard') {
      // 不拦截浏览器导航、功能键或未分配的系统快捷键。
      if (!s.action && !keyboardPosition(s.code)) return false
      if (b.device === 'keyboard' && keyboardPosition(s.code)) {
        const c = this.controls.scheme
        const swapped = keyActions.some((k) => k !== b.action && c.keys[k] === s.code)
        this.capture?.scope.dispose()
        this.save(assignKey(c, b.action, s.code), b, swapped)
        return true
      }
    } else if (b.device === 'gamepad' && buttonPosition(s.button)) {
      const c = this.controls.scheme
      const swapped = buttonActions.some((k) => k !== b.action && c.buttons[k] === s.button)
      this.capture?.scope.dispose()
      this.save(assignButton(c, b.action, s.button), b, swapped)
      return true
    }
    this.stack.notice(b.device === 'keyboard' ? '@controls.onlyKey' : '@controls.onlyPad')
    return true
  }
  private row(b: Binding, meta: string): PanelEntry {
    const key = id(b)
    return {
      key,
      label: '@controls.action.' + b.action,
      meta: this.capture?.id === key ? '@controls.listening' : meta,
      hint: '@controls.change',
      accept: () => this.listen(b),
    }
  }
  /** @brief 主设置页和操作子页使用同一个选项及可取消事件。 */
  touch(): PanelEntry {
    return {
      key: 'touch',
      label: '@controls.touch',
      hint: '@controls.touchHint',
      meta: '@controls.' + this.controls.touch,
      adjustable: true,
      accept: () => {
        const layout = this.controls.touch === 'dpad' ? 'joystick' : 'dpad'
        this.save({ ...this.controls.scheme, touch: layout }, { device: 'touch', layout })
      },
    }
  }
  page(page: CustomPage): Panel | undefined {
    const c = this.controls.scheme
    if (page === pages.keyboard)
      return {
        title: '@controls.keyboard',
        items: keyActions.map((action) =>
          this.row({ device: 'keyboard', action }, keyLabel(c.keys[action])),
        ),
      }
    if (page === pages.gamepad)
      return {
        title: '@controls.gamepad',
        items: buttonActions.map((action) =>
          this.row({ device: 'gamepad', action }, buttonLabel(c.buttons[action], c.faces)),
        ),
      }
    if (page === pages.controls)
      return {
        title: '@controls.name',
        items: [
          {
            key: 'keyboard',
            label: '@controls.keyboard',
            hint: '@controls.keyboardHint',
            accept: (n) => n.open(pages.keyboard),
          },
          {
            key: 'gamepad',
            label: '@controls.gamepad',
            hint: '@controls.gamepadHint',
            accept: (n) => n.open(pages.gamepad),
          },
          {
            key: 'faces',
            label: '@controls.faces',
            hint: '@controls.faceHint',
            meta: faceLabels(c.faces),
            adjustable: true,
            accept: ({ step = 1 }) =>
              this.save(
                {
                  ...c,
                  faces: styles[(styles.indexOf(c.faces) + step + styles.length) % styles.length],
                },
                { device: 'faces' },
              ),
          },
          this.touch(),
          {
            key: 'defaults',
            label: '@controls.defaults',
            hint: '@controls.resetHint',
            accept: (n) => n.open(pages.defaults),
          },
        ],
      }
    if (page === pages.defaults)
      return {
        title: '@controls.reset',
        items: [
          { key: 'keep', label: '@controls.keep', accept: (n) => n.back() },
          {
            key: 'reset',
            label: '@controls.defaults',
            hint: '@controls.resetHint',
            accept: (n) => {
              n.back()
              this.save(controlScheme(), { device: 'defaults' })
            },
          },
        ],
      }
  }
}
