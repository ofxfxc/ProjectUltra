/** @file 同一次鼠标、笔或触摸拖动只提交一笔。路点按实际显示尺寸拾取，坐标按房间范围截断。 */
import type { Point } from '../../../engine/index.ts'
import { travelLimits, travelArea } from '../../project/placement.ts'
import { input } from '../dom.ts'
import { whole, cursor } from '../lens/geometry.ts'
import { stroke } from '../stroke.ts'
import { nearestStop } from './paths.ts'
import type { RouteBook } from './book.ts'
import type { Repaint } from './form.ts'
import type { stage } from './play.ts'

const keys: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}
export function dragStops(
  b: RouteBook,
  view: ReturnType<typeof stage>,
  update: Repaint,
  signal: AbortSignal,
) {
  const { canvas } = view
  const r = travelLimits(b.page.map)
  const offset = { x: 0, y: 0 }
  const area = travelArea(b.page.map)
  function constrain(p: Point, snap: boolean) {
    const fit = (n: number, lo: number) => (snap ? Math.round((n - lo) / 24) * 24 + lo : n)
    return { x: whole(fit(p.x, area.x), r.x), y: whole(fit(p.y, area.y), r.y) }
  }
  function move(e: MouseEvent) {
    if (signal.aborted || view.live()) return
    const p = cursor(canvas, e)
    const at = constrain({ x: p.x + offset.x, y: p.y + offset.y }, input('move-snap').checked)
    if (b.set(at, 'move-drag')) update()
  }
  stroke(
    canvas,
    {
      begin(e) {
        if (view.live()) return false
        canvas.focus({ preventScroll: true })
        const p = cursor(canvas, e)
        const index = nearestStop(
          b.path?.points ?? [],
          b.step,
          p,
          Math.max(16, (10 * canvas.width) / canvas.getBoundingClientRect().width),
        )
        b.split()
        if (index < 0) {
          if (!b.insert(constrain(p, input('move-snap').checked), 'move-drag')) return false
          offset.x = offset.y = 0
        } else {
          b.focus(b.index, index)
          offset.x = b.point!.x - p.x
          offset.y = b.point!.y - p.y
        }
        update(true)
        return true
      },
      move,
      end() {
        b.split()
      },
    },
    signal,
  )
  canvas.addEventListener(
    'keydown',
    (e) => {
      if (view.live() || e.altKey || e.ctrlKey || e.metaKey) return
      const n = e.shiftKey ? 8 : 1
      const delta = keys[e.key]
      if (delta && b.point) {
        e.preventDefault()
        const { x, y } = b.point
        if (b.set(constrain({ x: x + n * delta[0], y: y + n * delta[1] }, false), 'move-keys')) update()
      } else if (e.key === 'Delete' && b.point) {
        e.preventDefault()
        if (b.reorder(0)) update(true)
      } else if (e.key === 'Insert') {
        e.preventDefault()
        if (b.insert()) update(true)
      }
    },
    { signal },
  )
  canvas.addEventListener(
    'keyup',
    (e) => {
      if (keys[e.key]) b.split()
    },
    { signal },
  )
  canvas.addEventListener('blur', () => b.split(), { signal })
}
