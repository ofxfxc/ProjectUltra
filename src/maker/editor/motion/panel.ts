/** @file 房间路线、物件移动与追击。对话框只编辑临时版本，应用时由作品历史整体验证。 */
import { nameOfRoom } from '../../project/atlas.ts'
import { stopLimit } from '../../project/movement.ts'
import { button, el, input, select, setText, options, hint } from '../dom.ts'
import type { Session } from '../state.ts'
import { RouteBook } from './book.ts'
import { players, roles } from './players.ts'
import { settings, directory } from './form.ts'
import { stage } from './play.ts'
import { dragStops } from './input.ts'

const mounted = new WeakMap<HTMLDialogElement, AbortController>()

function strip(b: RouteBook, blocked: number[], focus: (i: number) => void, scroll: boolean) {
  const wrap = el('move-order')
  const points = b.path?.points ?? []
  while (wrap.childElementCount > points.length) wrap.lastElementChild!.remove()
  for (const [n, p] of points.entries()) {
    let node = wrap.children[n] as HTMLButtonElement | undefined
    if (!node) {
      node = document.createElement('button')
      node.append(document.createElement('b'), document.createElement('small'))
      node.onclick = () => focus(n)
      wrap.append(node)
    }
    node.setAttribute('aria-current', String(b.step === n))
    node.dataset.blocked = String(blocked.includes(n))
    node.dataset.stop = String(n)
    const name = n + 1 + ' · ' + p.x + ', ' + p.y
    const cue = [p.run ? '»' : '', p.wait ? p.wait + ' ms' : '', p.cue].filter(Boolean).join(' · ')
    setText(node.firstElementChild as HTMLElement, name)
    setText(node.lastElementChild as HTMLElement, cue || '—')
    node.title = name + (cue ? ' · ' + cue : '')
    if (scroll && b.step === n) {
      const a = node.getBoundingClientRect(),
        view = wrap.getBoundingClientRect()
      if (a.left < view.left) wrap.scrollLeft += a.left - view.left
      else if (a.right > view.right) wrap.scrollLeft += a.right - view.right
    }
  }
}

/** @brief 两个入口共用同一份编辑器和本地撤销序列。 */
export function openMotion(s: Session, actor?: string) {
  const dialog = el<HTMLDialogElement>('move-dialog')
  if (dialog.open) return
  mounted.get(dialog)?.abort()
  const life = new AbortController()
  mounted.set(dialog, life)
  const { signal } = life,
    { tr } = s
  const b = new RouteBook(s.draft, s.board.room, actor, s.board.followers)
  s.history.split()
  const error = el('move-error')
  const fail = (e: unknown) => {
    setText(error, tr('move.budget') + ' ' + (e instanceof Error ? e.message : String(e)))
    error.hidden = false
  }
  const view = stage(s, b, signal, fail)
  function refresh(full = false) {
    const focus = full ? document.activeElement?.id : ''
    error.hidden = true
    if (full) settings(s, b, refresh)
    directory(s, b)
    button('move-undo').disabled = !b.canUndo
    button('move-redo').disabled = !b.canRedo
    button('move-cast').disabled = b.crowded
    button('move-delete').disabled = !b.path || !!b.refs.length
    button('move-copy').disabled = !b.path || b.full
    button('move-add').disabled = b.full
    select('move-path').disabled = !b.path
    button('move-append').disabled = b.filled
    button('move-clone').disabled = !b.point || b.filled
    button('move-left').disabled = !b.step
    button('move-right').disabled = !b.path || b.step >= b.path.points.length - 1
    button('move-cut').disabled = (b.path?.points.length ?? 0) < 2
    if (b.path) setText(el('move-stops'), b.path.points.length + ' / ' + stopLimit)
    if (b.point && !full)
      for (const k of ['x', 'y'] as const) {
        const node = input('move-stop-' + k)
        if (document.activeElement !== node && node.value !== String(b.point[k]))
          node.value = String(b.point[k])
      }
    try {
      const blocked = view.edit()
      strip(
        b,
        blocked,
        (i) => {
          b.focus(b.index, i)
          refresh(true)
        },
        full,
      )
      button('move-apply').disabled = false
    } catch (e) {
      button('move-apply').disabled = true
      fail(e)
    }
    if (focus && focus !== document.activeElement?.id)
      document.getElementById(focus)?.focus({ preventScroll: true })
  }
  const act = (id: string, run: () => void) =>
    (button('move-' + id).onclick = () => {
      run()
      refresh(true)
      if (id === 'add' || id === 'append') view.canvas.focus({ preventScroll: true })
    })
  const cast = select('move-person')
  options(cast, roles, (_, i) => players[roles[i]].name[s.draft.locale])
  const choose = select('move-actor')
  choose.onchange = () => {
    b.choose(choose.value)
    refresh(true)
  }
  const path = select('move-path')
  path.onchange = () => {
    b.focus(path.selectedIndex)
    refresh(true)
  }
  act('cast', () => {
    const key = roles[cast.selectedIndex]
    if (b.addPlayer(s.draft, key, s.board.followers))
      cast.selectedIndex = (cast.selectedIndex + 1) % roles.length
  })
  act('bind', () => b.bind(b.path?.id))
  act('add', () => b.add())
  act('copy', () => b.add(true))
  act('delete', () => b.drop())
  act('append', () => b.insert())
  act('clone', () => b.insert(undefined, undefined, true))
  act('left', () => b.reorder(-1))
  act('right', () => b.reorder(1))
  act('cut', () => b.reorder(0))
  act('undo', () => b.undo())
  act('redo', () => b.undo(true))
  dragStops(b, view, refresh, signal)
  button('move-cancel').onclick = () => dialog.close()
  button('move-apply').onclick = () => {
    const previous = s.board.id
    try {
      if (
        (s.board.editing || b.pieces.length !== (s.page.pieces?.length ?? 0)) &&
        b.actor &&
        !s.board.floor.editing
      )
        s.board.id = b.actor.id
      s.edit((d) => b.write(d))
      if (previous !== s.board.id) s.refresh(false)
      dialog.close()
    } catch (e) {
      s.board.id = previous
      fail(e)
    }
  }
  dialog.onkeydown = (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return
    const key = e.key.toLowerCase()
    if (key !== 'z' && key !== 'y') return
    e.stopPropagation()
    e.preventDefault()
    if (b.undo(e.shiftKey || key === 'y')) refresh(true)
  }
  dialog.onclose = () => {
    if (!dialog.open) life.abort()
  }
  signal.addEventListener(
    'abort',
    () => {
      for (const n of dialog.querySelectorAll<HTMLElement>('input,select,button'))
        n.onclick = n.onchange = n.onblur = n.oninput = null
      for (const id of ['order', 'mobile', 'first', 'alarm', 'fields', 'point', 'actor', 'path'])
        el('move-' + id).replaceChildren()
      dialog.onclose = dialog.onkeydown = null
      mounted.delete(dialog)
    },
    { once: true },
  )
  el<HTMLDetailsElement>('move-watch').open = !!b.actor?.motion?.chase
  input('move-snap').checked = input('move-lens').checked = false
  input('move-ink').checked = true
  select('move-mode').value = 'solo'
  setText(el('move-room'), nameOfRoom(s.draft, b.room))
  dialog.showModal()
  refresh(true)
  for (const group of dialog.querySelectorAll('.move-space,.move-work,.move-settings'))
    group.scrollTop = 0
  ;(b.actor ? choose : button('move-cast')).focus({ preventScroll: true })
}
export function motionPanel(s: Session) {
  button('move-open').onclick = () => openMotion(s)
  button('piece-move').onclick = () => openMotion(s, s.board.id)
  return () => {
    const count = s.page.paths?.length ?? 0
    const actors = s.page.pieces?.filter((p) => p.motion && !p.pin).length ?? 0
    setText(el('move-count'), actors || count ? actors + ' · ' + count : s.tr('logic.none'))
    hint(
      button('move-open'),
      s.tr('move.actor') + ' ' + actors + ' · ' + s.tr('move.path') + ' ' + count,
    )
  }
}
