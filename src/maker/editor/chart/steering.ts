/** @file 试躲的方向键和指针。捕获、失焦、切换控件时都释放按键。 */
import type { Point } from '../../../engine/index.ts'
import { pointer } from './canvas.ts'
import { nearest, type Guides, type Grip } from './handles.ts'
import type { ChartBook } from './book.ts'
import type { ChartUI } from './ui.ts'
import { el, input, select } from '../dom.ts'

type Drag = { id: number; start: Point; grip: Grip }
const mapping = new Map([
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['ArrowUp', 'up'],
  ['ArrowDown', 'down'],
  ['KeyZ', 'ok'],
  ['KeyX', 'back'],
])
export const zoom = (canvas: HTMLCanvasElement) =>
  Number(select('chart-zoom').value) || canvas.height / 320

/** @brief 拖动手柄以抓取时的参考系为准。预演重复建场不会导致拖动中断。 */
export function steering(
  canvas: HTMLCanvasElement,
  b: ChartBook,
  ui: ChartUI,
  signal: AbortSignal,
  handles: () => Guides | undefined,
  pause: () => void,
) {
  const dialog = el('chart-dialog')
  const enabled = () => input('chart-control').checked
  const held = new Set<string>()
  let target: Point | undefined
  let drag: Drag | undefined
  const find = (p: Point, touch: boolean) =>
    nearest(
      handles()?.grips ?? [],
      p,
      ((touch ? 22 : 14) * canvas.width) / canvas.clientWidth / zoom(canvas),
    )
  const release = () => {
    if (drag) b.split()
    drag = undefined
    target = undefined
  }
  const reset = () => {
    held.clear()
    release()
  }
  dialog.addEventListener(
    'keydown',
    (e) => {
      const key = mapping.get(e.code)
      if (
        !enabled() ||
        !key ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target instanceof HTMLSelectElement ||
        (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox')
      )
        return
      e.preventDefault()
      target = undefined
      held.add(key)
    },
    { signal },
  )
  dialog.addEventListener(
    'keyup',
    (e) => {
      const key = mapping.get(e.code)
      if (key) held.delete(key)
    },
    { signal },
  )
  window.addEventListener('blur', reset, { signal })
  input('chart-control').addEventListener('change', reset, { signal })
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || !e.isPrimary) return
      const start = pointer(canvas, e, zoom(canvas))
      if (enabled()) target = start
      else {
        const grip = find(start, e.pointerType !== 'mouse')
        if (!grip) return
        pause()
        b.split()
        drag = { id: e.pointerId, start, grip }
      }
      e.preventDefault()
      canvas.focus({ preventScroll: true })
      canvas.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!e.isPrimary) return
      const p = pointer(canvas, e, zoom(canvas))
      if (enabled()) {
        canvas.style.cursor = 'crosshair'
        if (canvas.hasPointerCapture(e.pointerId)) target = p
        return
      }
      if (!drag) {
        canvas.style.cursor = find(p, e.pointerType !== 'mouse') ? 'grab' : 'default'
        return
      }
      if (drag.id !== e.pointerId) return
      const { grip, start } = drag
      canvas.style.cursor = 'grabbing'
      const point = { x: grip.pos.x + p.x - start.x, y: grip.pos.y + p.y - start.y }
      ui.change(
        b.update((c) => grip.write(c, point, e.shiftKey), 'drag'),
        true,
      )
    },
    { signal },
  )
  for (const event of ['pointercancel', 'lostpointercapture', 'pointerup'] as const)
    canvas.addEventListener(
      event,
      (e) => {
        if (!e.isPrimary) return
        canvas.style.cursor = ''
        release()
      },
      { signal },
    )
  return { current: () => (enabled() ? { held, pointer: target } : undefined), reset }
}
