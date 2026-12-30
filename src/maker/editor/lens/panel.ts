/** @file 房间机位的临时取景器。取消不写原稿，应用只占一次全局撤销。 */
import { nameOfRoom } from '../../project/atlas.ts'
import { readLens } from '../../project/lens/read.ts'
import type { Session } from '../state.ts'
import { button, el, setText } from '../dom.ts'
import { LensBook } from './book.ts'
import { LensPreview } from './preview.ts'
import { pilot } from './pilot.ts'
import { fields } from './fields.ts'
import { strip } from './strip.ts'
import { transport } from './transport.ts'

function release(dialog: HTMLDialogElement) {
  for (const n of dialog.querySelectorAll<HTMLElement>('button,select,canvas,input')) {
    n.onclick = n.oninput = n.onchange = n.onblur = n.onkeydown = n.onkeyup = null
  }
  el('lens-sliders').replaceChildren()
  el('lens-blocks').replaceChildren()
  el('lens-shots').replaceChildren()
  dialog.onkeydown = dialog.onclose = null
}

function open(s: Session) {
  const modal = el<HTMLDialogElement>('lens-dialog')
  if (modal.open) return
  s.history.split()
  const b = new LensBook(s.page.lens)
  const scene = new LensPreview(s, b)
  const clicks = new AbortController()
  const player = transport(s, b, scene)
  const inspector = fields(s, b, refresh)
  const film = strip(s, b, refresh)
  const controls = pilot(s, b, scene, refresh, player.request, clicks.signal)
  function refresh() {
    inspector()
    film()
    controls()
    player.reset()
  }
  setText(el('lens-room'), nameOfRoom(s.draft, s.board.room))
  button('lens-apply').onclick = () => {
    const plan = readLens(b.plan)
    modal.close()
    s.editPage((page) => {
      page.lens = plan
    })
  }
  button('lens-cancel').onclick = () => modal.close()
  modal.onkeydown = (e) => {
    if (e.altKey || !(e.ctrlKey || e.metaKey)) return
    const key = e.key.toLowerCase()
    if (key !== 'z' && key !== 'y') return
    e.preventDefault()
    if (b.undo(e.shiftKey || key === 'y')) refresh()
  }
  modal.onclose = () => {
    clicks.abort()
    player.stop()
    scene.dispose()
    release(modal)
  }
  modal.showModal()
  refresh()
  el('lens-frame').focus({ preventScroll: true })
}

export function lensPanel(s: Session) {
  const remove = button('lens-remove')
  button('lens-open').onclick = () => open(s)
  remove.onclick = () =>
    s.editPage((page) => {
      delete page.lens
    })
  return () => {
    const n = s.page.lens?.shots.length
    setText(el('lens-count'), n ? s.tr('lens.count') + ' × ' + n : s.tr('lens.none'))
    remove.hidden = !n
  }
}
