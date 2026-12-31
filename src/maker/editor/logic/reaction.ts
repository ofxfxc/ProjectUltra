/** @file 在俯视图试演单条动作。使用排练世界的静态演员，拖动时间轴不执行条件、声音或关键帧。 */
import type { Game } from '../../../engine/index.ts'
import { styles } from '../../../player/styles.ts'
import { drawMap } from '../../project/map.ts'
import { actorKey } from '../../project/logic/acting.ts'
import { gestureFrame } from '../../project/logic/gesture.ts'
import type { Session } from '../state.ts'
import { button, el, input, setText } from '../dom.ts'
import type { RuleBook } from './book.ts'

export function reactionPreview(
  s: Session,
  b: RuleBook,
  game: Game,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  reset: () => void,
) {
  const c = canvas.getContext('2d')!
  let stop: (() => void) | undefined
  function clear() {
    stop?.()
    stop = undefined
    delete canvas.dataset.gesture
  }
  signal.addEventListener('abort', clear, { once: true })
  function show(i: number, sample?: number) {
    const a = b.rule?.actions[i]
    if (!a || a.type !== 'gesture' || signal.aborted) return
    const duration = a.duration
    const id = 'logic-action-' + i + '-'
    const node = button(id + 'play')
    const toggle = sample === undefined && node.getAttribute('aria-pressed') === 'true'
    clear()
    if (toggle) {
      reset()
      return
    }
    const slider = input(id + 'seek')
    const percent = el(id + 'percent')
    let raf = 0,
      first = 0,
      t = 0,
      visible = false
    const remove = styles.depth.patch(game.scope, (base, who) => {
      if (actorKey(who) !== a.actor) return base
      visible = base.alpha > 0
      return { ...base, ...gestureFrame(a, t, base) }
    })
    function state(active: boolean) {
      node.setAttribute('aria-pressed', String(active))
      setText(node, s.tr(active ? 'gesture.stop' : 'gesture.preview'))
    }
    stop = () => {
      cancelAnimationFrame(raf)
      remove()
      state(false)
    }
    function render(progress: number) {
      t = Math.min(1, Math.max(0, progress))
      visible = false
      c.save()
      try {
        c.imageSmoothingEnabled = false
        drawMap(c, game, 0.6 + (duration * t) / 1000, true, true)
      } finally {
        c.restore()
      }
      slider.value = String(Math.round(t * 100))
      setText(percent, slider.value + '%')
      canvas.dataset.gesture = slider.value
      setText(el('logic-note'), s.tr(visible ? 'gesture.live' : 'gesture.unseen'))
    }
    function advance(now: number) {
      if (!first) first = now
      render((now - first) / duration)
      if (!visible || t >= 1) {
        clear()
        if (visible) reset()
        return
      }
      raf = requestAnimationFrame(advance)
    }
    if (sample !== undefined) render(sample / 100)
    else {
      state(true)
      if (window.matchMedia('(max-width: 865px)').matches) canvas.scrollIntoView({ block: 'center' })
      raf = requestAnimationFrame(advance)
    }
  }
  return { clear, show }
}
