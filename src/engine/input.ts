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
  KeyM: 'mute',
}

/** @brief 将物理按键和多点触控统一为游戏动作，按逻辑步消费。 */
export class Input {
  /** @brief 仍有至少一个输入源按住的动作。 */
  readonly held = new Set<string>()
  /** @brief 本步新触发的动作，包括两帧之间按下又松开的短按。 */
  readonly pressed = new Set<string>()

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
        const action = actions[event.code]
        if (!action || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
        if (
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.matches('input, textarea, select'))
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
    if (this.sources.has(source)) return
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
        if (event.button !== 0) return
        event.preventDefault()
        button.setPointerCapture(event.pointerId)
        this.hold(`pointer:${event.pointerId}`, action)
      },
      { signal },
    )
    const release = (event: PointerEvent) => this.release(`pointer:${event.pointerId}`)
    button.addEventListener('pointerup', release, { signal })
    button.addEventListener('pointercancel', release, { signal })
    button.addEventListener('lostpointercapture', release, { signal })
  }

  /**
   * @brief 触发一次即时动作，不改变长按状态。
   * @param action 要发送的游戏动作。
   */
  tap(action: string): void {
    this.pressed.add(action)
    this.onGesture()
  }

  /** @brief 每个逻辑步结束时调用，保留仍在按住的动作。 */
  endStep(): void {
    this.pressed.clear()
  }

  /** @brief 清空全部输入状态，防止失焦或切换场景时持续移动。 */
  clear(): void {
    this.sources.clear()
    this.held.clear()
    this.endStep()
  }

  /** @brief 解除所有键盘、触控及焦点监听，并清空状态。 */
  dispose(): void {
    this.listeners.abort()
    this.clear()
  }
}
