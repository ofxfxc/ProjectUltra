/** @file 方向盘仅在受控的拖动中更新。所有指针互相独立，宿主可随时清空或拆掉面板。 */

/**
 * @brief 把触点转换为两个可独立按住的动作。返回空对象进入死区。
 * @param x 横向位置，左边缘为 -1，右边缘为 1，捕获后的拖动可越界。
 * @param y 纵向位置，顶部为 -1，底部为 1。
 * @param bounds 本次取样时面板的 CSS 矩形。
 * @param event 原始指针事件，可按触控笔、手指或鼠标调整映射。
 */
export type PadMapping = (
  x: number,
  y: number,
  bounds: DOMRectReadOnly,
  event: PointerEvent,
) => { x?: string; y?: string }

/**
 * @internal 接收没有指针序列的独立点击。方向区捕获指针时，松开和点击的目标可能分别是
 * 面板和内部按钮。WebKit 也可能将同一次触摸的 click 报为另一个鼠标指针。
 * 因此在共同的捕获面上消费一次配对点击，始终放行键盘和读屏激活。
 */
export function bindClickFallback(
  surface: HTMLElement,
  signal: AbortSignal,
  activate: (event: MouseEvent) => void,
) {
  let releasedAt = -Infinity
  surface.addEventListener(
    'pointerup',
    (event) => {
      if (event.button === 0) releasedAt = event.timeStamp
    },
    { signal },
  )
  surface.addEventListener(
    'click',
    (event) => {
      // 部分触摸设备延迟约 300 ms 合成鼠标点击。拖出面板而未生成点击时，旧配对自动失效。
      if (event.detail !== 0) {
        const paired = Math.abs(event.timeStamp - releasedAt) <= 500
        releasedAt = -Infinity
        if (paired) return
      }
      activate(event)
    },
    { signal },
  )
}

/** @internal 将界面的指针捕获与输入实例的动作表隔离。 */
export function touchPad(
  pad: HTMLElement,
  read: PadMapping,
  enabled: () => boolean,
  write: (id: number, x?: string, y?: string) => void,
  end?: (id: number) => void,
) {
  const events = new AbortController()
  const { signal } = events
  const active = new Set<number>()
  let bounds: DOMRectReadOnly | undefined

  function finish(id: number) {
    if (!active.delete(id)) return
    write(id)
    if (pad.hasPointerCapture(id)) pad.releasePointerCapture(id)
    try {
      end?.(id)
    } catch (error) {
      // 自定义摇杆的外观代码异常也必须继续松开其他指针和设备。
      if (typeof window.reportError === 'function') window.reportError(error)
      else console.error(error)
    }
  }
  function cancel() {
    for (const id of active) finish(id)
  }
  function sample(event: PointerEvent) {
    const id = event.pointerId
    if (!active.has(id)) return
    const box = pad.getBoundingClientRect()
    if (!enabled() || !pad.hasPointerCapture(id) || !box.width || !box.height) return finish(id)
    bounds = box
    try {
      const point = read(
        ((event.clientX - box.left) * 2) / box.width - 1,
        ((event.clientY - box.top) * 2) / box.height - 1,
        box,
        event,
      )
      if (active.has(id) && enabled()) {
        write(id, point.x, point.y)
        // 同步手势回调也可能切换输入层。
        if (!active.has(id)) write(id)
      }
    } catch (error) {
      finish(id)
      throw error
    }
  }
  // 旋转屏幕或浏览器工具栏伸缩时，仅打断真正移动或变形的面板。
  window.addEventListener(
    'resize',
    () => {
      if (!active.size || !bounds) return
      const box = pad.getBoundingClientRect()
      if (
        box.width !== bounds.width ||
        box.height !== bounds.height ||
        box.left !== bounds.left ||
        box.top !== bounds.top
      )
        cancel()
    },
    { signal },
  )
  pad.addEventListener(
    'pointerdown',
    (e) => {
      if (
        !enabled() ||
        e.button !== 0 ||
        (e.target instanceof Element && e.target.closest('[data-key="menu"]'))
      )
        return
      e.preventDefault()
      pad.setPointerCapture(e.pointerId)
      active.add(e.pointerId)
      sample(e)
    },
    { signal },
  )
  pad.addEventListener('pointermove', sample, { signal })
  const release = (e: PointerEvent) => finish(e.pointerId)
  pad.addEventListener('pointerup', release, { signal })
  pad.addEventListener('pointercancel', release, { signal })
  pad.addEventListener('lostpointercapture', release, { signal })
  return {
    cancel,
    dispose() {
      events.abort()
      cancel()
    },
  }
}
