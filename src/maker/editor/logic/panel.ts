/** @file 房间事件台。与取景器一样，只在应用时触碰草稿和全局历史。 */
import { seatCount } from '../../project/crew/model.ts'
import { nameOfRoom } from '../../project/atlas.ts'
import { limits } from '../../project/logic/model.ts'
import { readRules } from '../../project/logic/read.ts'
import { missing } from '../../project/logic/references.ts'
import { homeId } from '../../project/route.ts'
import { spareWire } from '../court.ts'
import { button, el, select, setText } from '../dom.ts'
import { roomOptions } from '../room-options.ts'
import type { Session } from '../state.ts'
import { RuleBook } from './book.ts'
import { makeOrder, makeTest } from './choices.ts'
import { preview } from './preview.ts'
import { rows, type Refresh } from './rows.ts'
import { settings, times } from './settings.ts'

const mounted = new WeakMap<HTMLDialogElement, AbortController>()

function release(dialog: HTMLDialogElement) {
  for (const node of dialog.querySelectorAll<HTMLElement>('input,select,button,canvas')) {
    node.onclick = node.onchange = node.oninput = node.onblur = node.onkeydown = node.onkeyup = null
  }
  for (const id of ['meta', 'time', 'tests', 'actions', 'probe', 'list', 'target'])
    el('logic-' + id).replaceChildren()
  dialog.onkeydown = dialog.onclose = null
  mounted.delete(dialog)
}

/** @brief 独立管理结构刷新和预演刷新。输入、拖动只更新当前读数。 */
export function openLogic(s: Session, id?: string) {
  const dialog = el<HTMLDialogElement>('logic-dialog')
  if (dialog.open) return
  mounted.get(dialog)?.abort()
  const life = new AbortController()
  mounted.set(dialog, life)
  life.signal.addEventListener('abort', () => release(dialog), { once: true })
  const { tr, page } = s
  s.history.split()
  const b = new RuleBook(page.logic)
  if (id) b.select(b.rows.findIndex((r) => r.id === id))
  const list = select('logic-list')
  const ui: Refresh = {
    assumed: new Map(),
    preview: paint,
    mark: (i) => stage.mark(i),
    perform: (i, n) => stage.perform(i, n),
    form,
    inspect(i, draw) {
      stage.inspect(i, draw)
      if (el('logic-tests').childElementCount === b.rule?.tests.length) stage.refresh()
    },
  }
  const stage = preview(s, b, ui, life.signal)
  function paint() {
    button('logic-undo').disabled = !b.canUndo
    button('logic-redo').disabled = !b.canRedo
    const names = b.rows.map((r, i): [string, string] => [
      r.id,
      (missing(page, r, seatCount(s.draft)).length ? '! ' : !r.enabled ? '– ' : '') +
        (i + 1) +
        ' · ' +
        (r.title.trim() || tr('logic.untitled')),
    ])
    roomOptions(list, names.length ? names : [['', tr('logic.none')]], b.rule?.id ?? '')
    times(b)
    stage.refresh()
  }
  function form(focus?: string) {
    const previous = document.activeElement?.id
    const r = b.rule
    setText(el('logic-total'), b.rows.length + ' / ' + limits.rules)
    button('logic-add').disabled = b.full
    button('logic-copy').disabled = b.full || !r
    button('logic-up').disabled = !b.index
    button('logic-down').disabled = b.index >= b.rows.length - 1
    button('logic-remove').disabled = list.disabled = !r
    el('logic-empty').hidden = !!r
    el('logic-flow').hidden = !r
    button('logic-add-test').disabled = !r || r.tests.length >= limits.checks
    button('logic-add-action').disabled = !r || r.actions.length >= limits.orders
    settings(s, b, ui)
    ui.assumed.clear()
    rows(s, b, ui)
    paint()
    const control = document.getElementById(focus ?? previous ?? '')
    if (control && dialog.contains(control) && document.activeElement !== control)
      control.focus({ preventScroll: !focus })
  }
  function change(first = false) {
    stage.inspect(0, b.rule?.tests[0].type === 'area')
    form(first ? 'logic-name' : undefined)
    el('logic-flow').parentElement!.scrollTop = 0
  }
  function history(redo = false) {
    if (b.undo(redo)) change()
  }
  list.onchange = () => {
    if (b.select(list.selectedIndex)) change()
  }
  button('logic-add').onclick = button('logic-create').onclick = () => {
    const id = s.board.room
    const wire = spareWire(
      id === homeId
        ? { ...s.draft, logic: b.rows }
        : { ...s.draft, rooms: s.draft.rooms?.map((r) => (r.id === id ? { ...r, logic: b.rows } : r)) },
    )
    if (b.add(false, wire)) change(true)
  }
  button('logic-copy').onclick = () => {
    if (b.add(true)) change(true)
  }
  button('logic-up').onclick = () => {
    if (b.move(-1)) form()
  }
  button('logic-down').onclick = () => {
    if (b.move(1)) form()
  }
  button('logic-remove').onclick = () => {
    if (b.remove()) change()
  }
  button('logic-add-test').onclick = () => {
    if (!b.append(makeTest(page, 'gate'))) return
    const i = b.rule!.tests.length - 1
    stage.inspect(i, false)
    form('logic-test-' + i + '-type')
  }
  button('logic-add-action').onclick = () => {
    if (b.append(makeOrder(page, 'sound')))
      form('logic-action-' + (b.rule!.actions.length - 1) + '-type')
  }
  button('logic-undo').onclick = () => history()
  button('logic-redo').onclick = () => history(true)
  button('logic-apply').onclick = () => {
    const logic = b.rows.length ? readRules(b.rows) : undefined
    dialog.close()
    s.editPage((p) => {
      if (logic) p.logic = logic
      else delete p.logic
    })
  }
  button('logic-cancel').onclick = () => dialog.close()
  dialog.onkeydown = (e) => {
    if (e.altKey || !(e.ctrlKey || e.metaKey)) return
    const k = e.key.toLowerCase()
    if (k !== 'z' && k !== 'y') return
    e.preventDefault()
    e.stopPropagation()
    history(e.shiftKey || k === 'y')
  }
  dialog.onclose = () => {
    if (!dialog.open) life.abort()
  }
  setText(el('logic-room'), nameOfRoom(s.draft, s.board.room))
  el<HTMLDetailsElement>('logic-sim').open = false
  el<HTMLDetailsElement>('logic-timing').open = false
  dialog.showModal()
  change()
  stage.refresh(true)
  ;(b.rule ? list : button('logic-create')).focus({ preventScroll: true })
}

export function logicPanel(s: Session) {
  button('logic-open').onclick = () => openLogic(s)
  return () => {
    const count = s.page.logic?.length ?? 0
    const lost = s.page.logic?.filter((r) => missing(s.page, r, seatCount(s.draft)).length).length ?? 0
    setText(
      el('logic-count'),
      count ? count + ' / ' + limits.rules + (lost ? ' · ! ' + lost : '') : s.tr('logic.none'),
    )
    el('logic-count').classList.toggle('concern', !!lost)
  }
}
