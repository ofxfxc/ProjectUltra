/** @file 编队布景。应用前只操作本地历史，取消或关闭窗口释放试映游戏和画笔。 */
import { stageLimit } from '../../project/backdrop.ts'
import { lineupFor, battleTitle } from '../../project/lineups.ts'
import { button, input, el, select, setText, options } from '../dom.ts'
import type { Session } from '../state.ts'
import { BackdropBook } from './book.ts'
import { controls } from './controls.ts'
import { preview } from './preview.ts'

export function openBackdrop(s: Session, focus?: string) {
  const dialog = el<HTMLDialogElement>('scene-dialog')
  const group = lineupFor(s.draft, s.battle)
  if (!group || dialog.open) return
  const { tr } = s
  const images = s.draft.art?.sources ?? []
  const b = new BackdropBook(group.backdrop, focus)
  const list = el('scene-list'),
    palette = select('scene-palette')
  const life = new AbortController()
  const signal = life.signal
  setText(el('scene-name'), battleTitle(s.draft, s.battle))
  setText(el('scene-hint'), tr(images.length ? 'scene.help' : 'scene.blank'))
  options(
    palette,
    images.map((x) => x.id),
    (_, i) => images[i].name,
  )
  if (b.row) palette.value = b.row.source
  palette.disabled = images.length === 0
  const tabs = Array.from({ length: stageLimit }, (_, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.id = 'scene-layer-' + i
    btn.onclick = () => {
      b.select(i)
      refresh()
    }
    return btn
  })
  list.replaceChildren(...tabs)
  const fields = controls(s, b, refresh)
  const paint = preview(s, b, refresh, signal)
  function refresh() {
    const n = b.scene.layers.length
    setText(el('scene-count'), n + ' / ' + stageLimit)
    button('scene-new').disabled = !images.length || n >= stageLimit
    button('scene-copy').disabled = !n || n >= stageLimit
    button('scene-back').disabled = b.index === 0
    button('scene-ahead').disabled = b.index >= n - 1
    button('scene-remove').disabled = !n
    button('scene-undo').disabled = !b.canUndo
    button('scene-redo').disabled = !b.canRedo
    input('scene-solo').disabled = !n
    select('scene-preview').disabled = !n
    tabs.forEach((btn, i) => {
      const row = b.scene.layers[i]
      btn.hidden = !row
      if (!row) return
      const image = images.find((m) => m.id === row.source)!
      const label = i + 1 + ' · ' + image.name + ' / ' + row.clip
      setText(btn, label)
      btn.title = label
      btn.setAttribute('aria-pressed', String(i === b.index))
    })
    fields()
    paint()
  }
  function change(fn: () => unknown, follow = false) {
    fn()
    refresh()
    if (follow && b.row) tabs[b.index].scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  button('scene-new').onclick = () => change(() => b.add(images[palette.selectedIndex]), true)
  button('scene-copy').onclick = () => change(() => b.add(images[palette.selectedIndex], true), true)
  button('scene-remove').onclick = () => change(() => b.remove(), true)
  button('scene-back').onclick = () => change(() => b.shift(-1), true)
  button('scene-ahead').onclick = () => change(() => b.shift(1), true)
  button('scene-undo').onclick = () => change(() => b.undo(), true)
  button('scene-redo').onclick = () => change(() => b.undo(true), true)
  function stop() {
    if (signal.aborted) return
    life.abort()
    for (const node of dialog.querySelectorAll<HTMLElement>('input,select,button'))
      node.onclick = node.oninput = node.onchange = null
    for (const id of ['scene-list', 'scene-numbers', 'scene-tests']) el(id).replaceChildren()
  }
  function close() {
    stop()
    dialog.close()
  }
  button('scene-cancel').onclick = close
  button('scene-apply').onclick = () => {
    s.edit((d) => b.save(lineupFor(d, group.id)!))
    close()
  }
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || e.altKey || !(e.ctrlKey || e.metaKey)) return
      const k = e.key.toLowerCase()
      if (k !== 'z' && k !== 'y') return
      e.preventDefault()
      e.stopPropagation()
      change(() => b.undo(e.shiftKey || k === 'y'), true)
    },
    { signal },
  )
  dialog.addEventListener(
    'close',
    () => {
      if (!dialog.open) stop()
    },
    { signal },
  )
  dialog.addEventListener('cancel', stop, { signal })
  refresh()
  dialog.showModal()
  dialog.scrollTop = 0
  if (b.row) tabs[b.index].focus({ preventScroll: true })
  else if (images.length) palette.focus({ preventScroll: true })
  else button('scene-cancel').focus({ preventScroll: true })
}
