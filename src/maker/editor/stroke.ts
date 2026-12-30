/** @file 地图和弹幕画板共用的一笔输入。部分触屏环境为鼠标保留 MouseEvent，触控仍用 PointerEvent。 */
interface Stroke {
  begin: (e: MouseEvent) => boolean
  move: (e: MouseEvent) => void
  end: () => void
  release?: (e: MouseEvent) => void
}

/** @brief 捕获一个主指针，失焦、取消或松手后收尾。只有未被指针处理的鼠标按下才走兼容路径。 */
export function stroke(root: HTMLElement, actions: Stroke, signal?: AbortSignal) {
  let active: number | 'mouse' | undefined
  let capture: AbortController | undefined
  const finish = (event?: MouseEvent) => {
    if (active === undefined) return
    active = undefined
    capture?.abort()
    capture = undefined
    try {
      if (event) actions.release?.(event)
    } finally {
      actions.end()
    }
  }
  const begin = (e: MouseEvent, id: number | 'mouse') => {
    if (active !== undefined || e.button !== 0 || !actions.begin(e)) return
    e.preventDefault()
    active = id
    capture = new AbortController()
    const { signal } = capture
    window.addEventListener('blur', () => finish(), { signal })
    if (id === 'mouse') {
      window.addEventListener('mousemove', (e) => (e.buttons & 1 ? actions.move(e) : finish()), {
        signal,
      })
      window.addEventListener(
        'mouseup',
        (e) => {
          if (e.button === 0) finish(e)
        },
        { signal },
      )
    } else root.setPointerCapture(id)
  }
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isPrimary) begin(e, e.pointerId)
    },
    { signal },
  )
  root.addEventListener(
    'pointermove',
    (e) => {
      if (active === e.pointerId) actions.move(e)
    },
    { signal },
  )
  root.addEventListener(
    'pointerup',
    (e) => {
      if (active === e.pointerId) finish(e)
    },
    { signal },
  )
  const cancel = (e: PointerEvent) => {
    if (active === e.pointerId) finish()
  }
  root.addEventListener('pointercancel', cancel, { signal })
  root.addEventListener('lostpointercapture', cancel, { signal })
  // 某些浏览器会在触摸结束后再合成一个鼠标点击，不能把刚画上的子弹又擦掉。
  root.addEventListener(
    'touchstart',
    (e) => {
      if (active !== undefined && e.cancelable) e.preventDefault()
    },
    { passive: false, signal },
  )
  root.addEventListener('mousedown', (e) => begin(e, 'mouse'), { signal })
  signal?.addEventListener('abort', () => finish(), { once: true })
  return () => active !== undefined
}
