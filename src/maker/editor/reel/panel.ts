/** @file 对白分镜编辑器。播放头、语言与局部历史在关闭时释放。 */
import { button, el, input, select, setText } from '../dom.ts'
import type { Locale } from '../../project/schema.ts'
import { kinds } from '../../project/reel.ts'
import type { Session } from '../state.ts'
import type { Book } from '../speech/book.ts'
import { Desk } from './desk.ts'
import { Monitor } from './monitor.ts'
import { timeline } from './timeline.ts'
import { fields } from './fields.ts'

/** @brief 点击画面时处理响应式缩放。键盘输入可继续设置画面以外的位置。 */
export function openReel(s: Session, b: Book, apply: () => void, focus?: number) {
  const modal = el<HTMLDialogElement>('reel-dialog')
  const canvas = el<HTMLCanvasElement>('reel-canvas')
  const t = s.tr
  const d = new Desk(b.row.reel, focus)
  const sources = s.draft.art?.sources ?? []
  const language = select('reel-locale')
  language.value = b.locale
  const locale = () => language.value as Locale
  const monitor = new Monitor(canvas, sources, () => time.tick(monitor))
  const time = timeline(s, d, locale, (i, at) => {
    d.select(i)
    refresh(false, at ?? center())
    el('reel-inspector').scrollTop = 0
  })
  const sync = fields(d, s, locale, refresh)
  const cover = el('reel-cover')
  const color = input('reel-background'),
    background = input('reel-bg')
  let to = false
  function center() {
    const a = d.selected
    return a ? a.at + Math.floor(a.duration / 2) : 0
  }
  function endpoint(end: boolean) {
    to = end
    button('reel-from-head').setAttribute('aria-pressed', String(!end))
    button('reel-to-head').setAttribute('aria-pressed', String(end))
  }
  function refresh(quick = false, position = monitor.time) {
    button('reel-undo').disabled = !d.back
    button('reel-redo').disabled = !d.forward
    button('reel-copy').disabled = d.full || !d.selected
    button('reel-down').disabled = !d.index
    button('reel-up').disabled = d.index >= d.tracks.length - 1
    cover.hidden = !!d.duration
    if (!d.duration) setText(cover, t(b.row.reel ? 'reel.removed' : 'reel.empty'))
    background.checked = !!d.background
    color.disabled = !d.background
    if (d.background && color.value !== d.background.toLowerCase()) color.value = d.background
    canvas.classList.toggle('editable', !!d.selected && d.selected.kind !== 'cue')
    if (!quick) sync()
    time.render()
    monitor.load(d, locale(), position)
  }
  function update(f: () => boolean) {
    if (!f()) return
    refresh(false, center())
    time.reveal()
  }
  function bind(id: string, run: () => void) {
    button('reel-' + id).onclick = run
  }
  for (const kind of kinds) {
    bind('add-' + kind, () => {
      const source = sources[0]
      const at = monitor.time
      const changed = d.add(
        kind,
        at,
        source && { source: source.id, clip: Object.keys(source.asset.clips)[0] },
      )
      if (!changed) return
      endpoint(false)
      refresh(false, at)
      time.reveal()
      el('reel-inspector').scrollTop = 0
      if (kind === 'caption') el('reel-text').focus({ preventScroll: true })
    })
  }
  bind('undo', () => update(() => d.undo()))
  bind('redo', () => update(() => d.undo(true)))
  bind('copy', () => update(() => d.copy()))
  bind('delete', () => update(() => d.remove()))
  bind('up', () => update(() => d.shift(1)))
  bind('down', () => update(() => d.shift(-1)))
  bind('from-head', () => endpoint(false))
  bind('to-head', () => endpoint(true))
  bind('start', () => monitor.seek(0))
  bind('play', () => monitor.play())
  bind('cancel', () => modal.close())
  bind('apply', () => {
    const reel = d.result()
    b.update((row) => {
      if (reel) row.reel = reel
      else delete row.reel
    })
    modal.close()
    apply()
  })
  color.value = d.background ?? '#080714'
  color.oninput = () => {
    if (d.paint(color.value, 'background')) refresh(true)
  }
  color.onblur = () => d.split()
  background.onchange = () => {
    if (d.paint(background.checked ? color.value : undefined)) refresh()
  }
  language.onchange = () => {
    d.split()
    refresh()
  }
  const head = input('reel-head')
  head.oninput = () => monitor.seek(head.valueAsNumber)
  canvas.onclick = (e) => {
    if (!d.selected || d.selected.kind === 'cue') return
    const r = canvas.getBoundingClientRect()
    const x = Math.round(((e.clientX - r.left) * 768) / r.width)
    const y = Math.round(((e.clientY - r.top) * 432) / r.height)
    if (
      d.update((track) => {
        if (to) {
          track.toX = x
          track.toY = y
        } else {
          track.x = x
          track.y = y
        }
      })
    )
      refresh(false, center())
  }
  modal.onkeydown = (e) => {
    e.stopPropagation()
    if (e.isComposing) return
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase()
      if (k === 'z' || k === 'y') {
        e.preventDefault()
        button(k === 'y' || e.shiftKey ? 'reel-redo' : 'reel-undo').click()
      }
    } else if (e.code === 'Space' && !(e.target as Element).closest('button,input,textarea,select')) {
      e.preventDefault()
      monitor.play()
    }
  }
  modal.onclose = () => {
    monitor.stop()
    time.clear()
    canvas.onclick = null
    for (const node of modal.querySelectorAll<HTMLElement>('button,input,textarea,select')) {
      node.oninput = node.onchange = node.onblur = node.onclick = null
      node.removeAttribute('aria-invalid')
    }
    modal.onkeydown = modal.onclose = null
  }
  button('reel-apply').disabled = false
  el('reel-error').hidden = true
  modal.showModal()
  endpoint(false)
  refresh(false, center())
  el('reel-layout').scrollTop = el('reel-inspector').scrollTop = 0
  if (d.selected) {
    time.reveal()
    if (focus !== undefined) el(d.selected.kind === 'caption' ? 'reel-text' : 'reel-source').focus()
  }
}
