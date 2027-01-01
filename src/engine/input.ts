import { gamepadActions, MenuRepeat, padDirection } from './controls.ts'
import { touchPad, type PadMapping } from './touch.ts'
export type { PadMapping } from './touch.ts'

const actions: Readonly<Record<string, string>> = {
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
}

/** @brief 将物理按键和多点触控统一为游戏动作，按逻辑步消费。 */
export class Input {
  /** @brief 仍有至少一个输入源按住的动作。 */
  readonly held = new Set<string>()
  /** @brief 本步新触发的动作，包括两帧之间按下又松开的短按。 */
  readonly pressed = new Set<string>()

  private readonly surfaces = new Map<HTMLElement, ReturnType<typeof touchPad>>()
  private surfaceId = 0
  private pad = new Set<string>()
  private readonly repeat = new MenuRepeat()
  private canReadPad = true
  private suspended = false
  private locks = 0
  private get blocked() {
    return this.suspended || this.locks > 0 || this.listeners.signal.aborted
  }

  private readonly keys = new Map<string, { action: string | null }[]>()
  private readonly sources = new Map<string, string>()
  private readonly listeners = new AbortController()
  private readonly onGesture: () => void

  /**
   * @brief 监听键盘和焦点变化。卸载游戏时调用 dispose。
   * @param onGesture 在手势事件内同步执行的回调，可用于激活音频。
   */
  constructor(onGesture: () => void) {
    this.onGesture = onGesture
    const { signal } = this.listeners
    window.addEventListener(
      'keydown',
      (event) => {
        if (this.blocked) return
        const binding = this.keys.get(event.code)?.at(-1)
        const action = binding
          ? binding.action
          : Object.hasOwn(actions, event.code)
            ? actions[event.code]
            : null
        if (!action || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
        if (
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            event.target.matches('input, textarea, select') ||
            (event.target.matches('button:focus-visible,a:focus-visible,summary:focus-visible') &&
              ['Space', 'Enter', 'NumpadEnter'].includes(event.code)))
        )
          return
        event.preventDefault()
        if (!event.repeat) this.hold(event.code, action)
      },
      { signal },
    )
    window.addEventListener('keyup', (event) => this.release(event.code), { signal })
    window.addEventListener('blur', () => this.clear(), { signal })
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.clear()
      },
      { signal },
    )
  }

  private hold(source: string, action: string) {
    if (this.blocked || this.sources.get(source) === action) return
    this.release(source)
    this.sources.set(source, action)
    if (!this.held.has(action)) this.pressed.add(action)
    this.held.add(action)
    this.onGesture()
  }

  private release(source: string) {
    const action = this.sources.get(source)
    if (action === undefined) return
    this.sources.delete(source)
    for (const remaining of this.sources.values()) if (remaining === action) return
    this.held.delete(action)
  }

  /** @brief 对话框打开时隔离所有输入，关闭时不补发按住的按钮。 */
  suspend(value: boolean) {
    this.suspended = value
    this.clear()
  }

  /**
   * @brief 独立占用输入。只有所有持有者归还并且 suspend(false) 后才接收新操作。
   * @return 可重复调用的归还函数。关窗时仍按着的手柄按钮须松开后再按。
   */
  lock(): () => void {
    if (this.listeners.signal.aborted) return () => {}
    let held = true
    if (++this.locks === 1) this.clear()
    return () => {
      if (!held) return
      held = false
      if (this.locks === 1 && !this.listeners.signal.aborted) this.poll(0)
      if (--this.locks === 0) this.clear()
    }
  }

  /**
   * @brief 为本实例覆盖一个 KeyboardEvent.code，null 禁用。后绑定者优先。
   * @return 可重复调用的解除函数，支持按任意顺序移除。覆盖按住的键会松开旧动作。
   */
  bindKey(code: string, action: string | null): () => void {
    if (!code || code.includes(':') || action === '') throw Error('无效的物理键或动作')
    if (this.listeners.signal.aborted) throw Error('输入设备已卸载')
    const bindings = this.keys.get(code) ?? []
    const binding = { action }
    this.release(code)
    bindings.push(binding)
    this.keys.set(code, bindings)
    return () => {
      const i = bindings.indexOf(binding)
      if (i < 0) return
      if (i === bindings.length - 1) this.release(code)
      bindings.splice(i, 1)
      if (bindings.length === 0) this.keys.delete(code)
    }
  }

  /** @brief 接收自制控制器。source 是物理按键标识，省略 action 释放按键。 */
  set(source: string, action?: string) {
    const id = 'custom:' + source
    if (action) this.hold(id, action)
    else this.release(id)
  }

  /** @brief 每个逻辑步开始时调用。失去窗口焦点或系统不允许时禁用手柄轮询。 */
  poll(dt: number, menu = false) {
    if (this.canReadPad && typeof navigator !== 'undefined' && navigator.getGamepads) {
      let next: Set<string>
      try {
        next = gamepadActions(
          document.hidden || !document.hasFocus() ? [] : navigator.getGamepads(),
          this.pad,
        )
      } catch {
        this.canReadPad = false
        next = new Set()
      }
      for (const key of this.pad) if (!next.has(key)) this.release('pad:' + key)
      for (const key of next) if (!this.pad.has(key)) this.hold('pad:' + key, key)
      this.pad = next
    }
    if (menu && !this.blocked) this.repeat.step(dt, this.held, this.pressed)
    else this.repeat.clear()
  }

  /**
   * @brief 绑定可同时控制两个动作的触控区域，允许多个指针和按钮并用。
   * @param pad 设置了 touch-action: none 的区域。同一元素重绑时会先松开原动作。
   * @param read 默认支持死区和斜向。可按面板尺寸、位置和设备类型自定动作名。
   * @returns 解除这一次绑定。重复调用和提前松开都不会影响其它设备。
   */
  bindPad(pad: HTMLElement, read: PadMapping = padDirection): () => void {
    if (this.listeners.signal.aborted) throw Error('输入设备已卸载')
    this.surfaces.get(pad)?.dispose()
    const key = 'touch:' + ++this.surfaceId + ':'
    const binding = touchPad(
      pad,
      read,
      () => !this.blocked,
      (id, x, y) => {
        const source = key + id
        if (x) this.hold(source + 'x', x)
        else this.release(source + 'x')
        if (y) this.hold(source + 'y', y)
        else this.release(source + 'y')
      },
    )
    this.surfaces.set(pad, binding)
    return () => {
      if (this.surfaces.get(pad) !== binding) return
      this.surfaces.delete(pad)
      binding.dispose()
    }
  }

  /**
   * @brief 将按钮绑定到动作。指针移出后仍可松开，支持方向和操作键同时按住。
   * @param button 触控按钮，建议设置 CSS 属性 touch-action 为 none。
   * @param action 动作名，如 up、ok 或 back。
   */
  bindButton(button: HTMLElement, action: string): void {
    const { signal } = this.listeners
    button.addEventListener(
      'pointerdown',
      (event) => {
        if (this.blocked || event.button !== 0) return
        event.preventDefault()
        button.setPointerCapture(event.pointerId)
        this.hold(`pointer:${event.pointerId}`, action)
      },
      { signal },
    )
    // 部分浏览器的兼容鼠标、键盘和辅助技术会直接激活按钮，没有前置 pointerdown。
    // 按下已提交一次的指针操作，其后合成的 click 不再提交。
    let paired = false
    const release = (event: PointerEvent) => this.release(`pointer:${event.pointerId}`)
    button.addEventListener(
      'pointerup',
      (event) => {
        paired = event.button === 0
        release(event)
      },
      { signal },
    )
    button.addEventListener(
      'click',
      (event) => {
        const skip = paired && event.detail !== 0
        paired = false
        if (!skip) this.tap(action)
      },
      { signal },
    )
    button.addEventListener('pointercancel', release, { signal })
    button.addEventListener('lostpointercapture', release, { signal })
  }

  /**
   * @brief 触发一次即时动作，不改变长按状态。
   * @param action 要发送的游戏动作。
   */
  tap(action: string): void {
    if (this.blocked) return
    this.pressed.add(action)
    this.onGesture()
  }

  /** @brief 每个逻辑步结束时调用，保留仍在按住的动作。 */
  endStep(): void {
    this.pressed.clear()
  }

  /** @brief 清空全部输入状态，防止失焦或切换场景时持续移动。 */
  clear(): void {
    for (const surface of this.surfaces.values()) surface.cancel()
    this.repeat.clear()
    this.sources.clear()
    this.held.clear()
    this.endStep()
  }

  /** @brief 解除所有键盘、触控及焦点监听，并清空状态。 */
  dispose(): void {
    this.listeners.abort()
    for (const surface of this.surfaces.values()) surface.dispose()
    this.surfaces.clear()
    this.keys.clear()
    this.clear()
  }
}
