/** @file 按上一镜到当前镜头的转场时长预演，拖动时直接采样，无需从头播放。 */
import type { Session } from '../state.ts'
import { button, input, setText, el } from '../dom.ts'
import type { LensBook } from './book.ts'
import type { LensPreview } from './preview.ts'

export function transport(s: Session, b: LensBook, scene: LensPreview) {
  const play = button('lens-play'),
    scrub = input('lens-scrub'),
    show = input('lens-grid')
  const fault = el('lens-failure')
  const frame = el('lens-frame')
  delete frame.dataset.shot
  delete frame.dataset.seek
  fault.hidden = true
  show.checked = false
  let elapsed = 1,
    origin: number | undefined,
    handle = 0
  function pause() {
    origin = undefined
    setText(play, s.tr('lens.play'))
  }
  function paint() {
    handle = 0
    if (origin !== undefined) {
      elapsed = Math.max(0, Math.min(1, (performance.now() - origin) / b.shot.duration))
      if (elapsed >= 1) pause()
    }
    try {
      scene.draw(elapsed, show.checked)
      fault.hidden = true
    } catch (error) {
      pause()
      setText(fault, s.tr('lens.error') + ' ' + (error instanceof Error ? error.message : String(error)))
      fault.hidden = false
    }
    frame.setAttribute('aria-busy', 'false')
    button('lens-apply').disabled = !fault.hidden
    scrub.value = String(Math.round(elapsed * 1000))
    setText(
      el('lens-time'),
      ((elapsed * b.shot.duration) / 1000).toFixed(2) +
        ' / ' +
        (b.shot.duration / 1000).toFixed(2) +
        ' s',
    )
    const n = b.shots.length
    const from = b.index || n
    setText(
      el('lens-path'),
      n === 1 ? '01' : String(from).padStart(2, '0') + ' → ' + String(b.index + 1).padStart(2, '0'),
    )
    if (fault.hidden && (origin !== undefined || scene.settling)) request()
  }
  function request() {
    if (!handle) {
      frame.setAttribute('aria-busy', 'true')
      handle = requestAnimationFrame(paint)
    }
  }
  function reset() {
    pause()
    elapsed = 1
    play.disabled = scrub.disabled = !b.shot.duration || b.shots.length < 2
    request()
  }
  play.onclick = () => {
    if (origin !== undefined) {
      pause()
      return
    }
    if (elapsed >= 1) elapsed = 0
    origin = performance.now() - elapsed * b.shot.duration
    setText(play, s.tr('lens.pause'))
    request()
  }
  scrub.oninput = () => {
    pause()
    elapsed = scrub.valueAsNumber / 1000
    request()
  }
  show.onchange = request
  return {
    reset,
    request,
    stop: () => {
      pause()
      cancelAnimationFrame(handle)
      frame.setAttribute('aria-busy', 'false')
    },
  }
}
