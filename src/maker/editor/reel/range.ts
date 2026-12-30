/** @file 时间条编辑。按下时固定时间比例，拖动途中不改变刻度，抬手后一次提交。 */
import { reelLimits } from '../../project/reel.ts'
type Span = { at: number; duration: number }
type Edge = 'first' | 'last' | 'move'

/** @brief 调整一端时固定对端。整体拖动保持时长，吸附只考虑允许范围内的边界。 */
export function trimRange(
  t: Span,
  edge: Edge,
  delta: number,
  marks: readonly number[] = [],
  radius = 0,
): Span {
  const end = t.at + t.duration
  const lo = edge === 'last' ? 1 - t.duration : -t.at
  const hi = edge === 'first' ? t.duration - 1 : reelLimits.time - end
  let n = Math.max(lo, Math.min(hi, Math.round(delta)))
  let distance = radius
  for (const anchor of edge === 'move' ? [t.at, end] : [edge === 'first' ? t.at : end]) {
    for (const x of marks) {
      const move = x - anchor,
        gap = Math.abs(delta - move)
      if (move < lo || move > hi || gap >= distance) continue
      distance = gap
      n = move
    }
  }
  const at = edge === 'last' ? t.at : t.at + n
  return { at, duration: (edge === 'first' ? end : end + n) - at }
}

/** @brief 拖动阶段只在时间条上预览。取消手势时还原原始位置和时长。 */
export function slideBar(
  bar: HTMLElement,
  read: () => { track: Span; duration: number; marks: number[] },
  save: (value: Span) => void,
) {
  const piece = bar.firstElementChild as HTMLElement
  let block = false
  let active = false
  function begin(e: MouseEvent, pointer?: PointerEvent) {
    if (active || e.button !== 0 || (pointer && !pointer.isPrimary)) return
    active = true
    const controller = new AbortController()
    const { signal } = controller
    block = false
    const start = e.clientX
    const { track, duration, marks } = read()
    const scale = duration / Math.max(1, bar.getBoundingClientRect().width)
    const r = piece.getBoundingClientRect()
    const grip = Math.min(r.width / 4, pointer?.pointerType === 'touch' ? 13 : 7)
    const edge = start - r.left < grip ? 'first' : r.right - start < grip ? 'last' : 'move'
    const style = piece.style.cssText
    let preview: Span | undefined
    const move = (event: MouseEvent) => {
      if (pointer && (event as PointerEvent).pointerId !== pointer.pointerId) return
      if (!preview && Math.abs(event.clientX - start) < 4) return
      preview = trimRange(
        track,
        edge,
        (event.clientX - start) * scale,
        marks,
        event.altKey ? 0 : 4 * scale,
      )
      const end = preview.at + preview.duration
      piece.style.left = (100 * preview.at) / duration + '%'
      piece.style.width = (100 * preview.duration) / duration + '%'
      bar.dataset.preview = (preview.at / 1000).toFixed(3) + ' – ' + (end / 1000).toFixed(3)
    }
    function finish(take: boolean) {
      if (!active) return
      active = false
      controller.abort()
      piece.style.cssText = style
      delete bar.dataset.preview
      if (take && preview) {
        block = true
        save(preview)
      }
    }
    const drop = () => finish(true),
      abort = () => finish(false)
    window.addEventListener('blur', abort, { signal })
    bar.closest('dialog')?.addEventListener('close', abort, { signal })
    if (pointer) {
      piece.setPointerCapture(pointer.pointerId)
      piece.addEventListener('pointermove', move, { signal })
      piece.addEventListener('pointerup', drop, { signal })
      piece.addEventListener('pointercancel', abort, { signal })
      piece.addEventListener('lostpointercapture', abort, { signal })
    } else {
      window.addEventListener('mousemove', move, { signal })
      window.addEventListener('mouseup', drop, { signal })
    }
  }
  piece.onpointerdown = (e) => begin(e, e)
  // 一些触屏浏览器接入鼠标时只产生 MouseEvent。同一次手势只开启一个会话。
  piece.onmousedown = (e) => begin(e)
  return () => {
    const skip = block
    block = false
    return skip
  }
}
