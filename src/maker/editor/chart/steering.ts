/** @file 试躲的方向键和指针。捕获、失焦、切换控件时都释放按键。 */
import type { Point } from '../../../engine/index.ts'
import { stroke } from '../stroke.ts'
import { pointer } from './canvas.ts'
import { nearest, type Guides, type Grip } from './handles.ts'
import type { ChartBook } from './book.ts'
import type { ChartUI } from './ui.ts'
import { el, input, select } from '../dom.ts'

type Drag = { start: Point; grip: Grip }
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
  function move(e: MouseEvent) {
    const p = pointer(canvas, e, zoom(canvas))
    if (enabled()) {
      target = p
      return
    }
    if (!drag) return
    const { grip, start } = drag
    const point = { x: grip.pos.x + p.x - start.x, y: grip.pos.y + p.y - start.y }
    ui.change(
      b.update((c) => grip.write(c, point, e.shiftKey), 'drag'),
      true,
    )
  }
  stroke(
    canvas,
    {
      begin(e) {
        const start = pointer(canvas, e, zoom(canvas))
        if (enabled()) target = start
        else {
          const grip = find(start, 'pointerType' in e && e.pointerType !== 'mouse')
          if (!grip) return false
          pause()
          b.split()
          drag = { start, grip }
        }
        canvas.style.cursor = drag ? 'grabbing' : 'crosshair'
        canvas.focus({ preventScroll: true })
        return true
      },
      move,
      release(e) {
        if (drag) move(e)
      },
      end() {
        canvas.style.cursor = ''
        release()
      },
    },
    signal,
  )
  canvas.addEventListener(
    'mousemove',
    (e) => {
      if (!drag)
        canvas.style.cursor = enabled()
          ? 'crosshair'
          : find(pointer(canvas, e, zoom(canvas)), false)
            ? 'grab'
            : 'default'
    },
    { signal },
  )
  return { current: () => (enabled() ? { held, pointer: target } : undefined), reset }
}
