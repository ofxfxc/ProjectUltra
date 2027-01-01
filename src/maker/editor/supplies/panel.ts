/** @file 在副本中编辑和试用物资，关闭不写入，应用合并成一次主历史操作。 */
import type { Session } from '../state.ts'
import { button, el, options, select, setText } from '../dom.ts'
import type { Locale } from '../../project/draft.ts'
import { sheets, SupplyBook } from './book.ts'
import type { Form } from './fields.ts'
import { content } from './pages.ts'
import { supplyScreen } from './screen.ts'
const openers = new WeakMap<Session, (target?: string, language?: Locale) => void>()
/** @brief 从发布检查跳回需要翻译的物资行。 */
export function openSupplies(s: Session, id?: string, language?: Locale) {
  openers.get(s)?.(id, language)
}
export function supplyPanel(s: Session, settle: () => void) {
  const dialog = el<HTMLDialogElement>('goods-dialog')
  let last: AbortController | undefined
  function open(target?: string, language?: Locale) {
    if (dialog.open) return
    settle()
    last?.abort()
    const life = (last = new AbortController())
    const book = new SupplyBook(s.draft, target),
      { tr } = s
    const ui: Form = { source: s.draft, book, locale: language ?? s.draft.locale, tr, update, draw }
    const form = el('goods-form'),
      picker = select('goods-pick'),
      locale = select('goods-locale')
    const alert = el('goods-error'),
      apply = button('goods-apply')
    const screen = supplyScreen(ui, life.signal)
    locale.value = ui.locale
    function note(msg = '') {
      alert.hidden = !msg
      setText(alert, msg)
    }
    function update(choose = false) {
      const problem = book.problem
      note(
        !problem
          ? ''
          : problem.endsWith('inventory.pocket')
            ? tr('goods.over')
            : problem.endsWith('.effect')
              ? tr('goods.needEffect')
              : problem.endsWith('.reviveOnly')
                ? tr('goods.needRevive')
                : tr('goods.wrong') + ' · ' + problem,
      )
      apply.disabled = !!problem
      button('goods-undo').disabled = !book.canUndo
      button('goods-redo').disabled = !book.canRedo
      const list = book.list,
        refs = book.references
      const loc = ui.locale
      el('goods-manage').hidden = book.sheet === 'settings'
      if (book.sheet === 'settings') {
        const limit = book.data.inventory.pocket
        setText(el('goods-load'), tr('goods.pocket') + '   ' + book.used + ' / ' + (limit ?? '∞'))
      } else {
        options(
          picker,
          list.map((v) => v.id),
          (id, i) => i + 1 + ' · ' + (list[i].name[loc].trim() || id),
        )
        picker.value = book.entry?.id ?? ''
        picker.disabled = !list.length
        setText(el('goods-id'), book.entry?.id ?? '')
        el('goods-refs').hidden = !refs.length
        setText(el('goods-refs'), tr('goods.used') + '   ' + refs.join(' · '))
        button('goods-add').disabled = !book.available
        button('goods-copy').disabled = !book.available || !list.length
        button('goods-remove').disabled = !list.length || !!refs.length
        button('goods-remove').title = refs.length
          ? tr('goods.block') + ' · ' + refs.join(', ')
          : tr('goods.remove')
        button('goods-up').disabled = !book.index
        button('goods-down').disabled = book.index >= list.length - 1
      }
      try {
        screen.start(choose)
      } catch (e) {
        note(tr('crew.failure') + ' · ' + String(e))
      }
    }
    function draw(choose = false) {
      for (const k of sheets) button('goods-' + k).setAttribute('aria-pressed', String(k === book.sheet))
      content(ui, form)
      update(choose)
    }
    function jump() {
      draw(true)
      const name = el<HTMLInputElement>('goods-name')
      name.focus()
      name.select()
    }
    function history(redo = false) {
      if (book.undo(redo)) draw(true)
    }
    for (const k of sheets)
      button('goods-' + k).onclick = () => {
        book.select(k)
        draw(true)
      }
    picker.onchange = () => {
      book.select(book.sheet, picker.selectedIndex)
      draw(true)
    }
    locale.onchange = () => {
      book.split()
      ui.locale = locale.value as Locale
      draw()
    }
    button('goods-undo').onclick = () => history()
    button('goods-redo').onclick = () => history(true)
    button('goods-up').onclick = () => {
      if (book.shift(-1)) draw()
    }
    button('goods-down').onclick = () => {
      if (book.shift(1)) draw()
    }
    button('goods-add').onclick = () => {
      if (book.add()) jump()
    }
    button('goods-copy').onclick = () => {
      if (book.add(true)) jump()
    }
    button('goods-remove').onclick = () => {
      if (book.remove()) draw(true)
    }
    button('goods-cancel').onclick = () => dialog.close()
    apply.onclick = () => {
      if (book.problem) return
      try {
        s.edit((d) => book.save(d))
        dialog.close()
      } catch (e) {
        note(e instanceof Error ? e.message : String(e))
      }
    }
    dialog.onkeydown = (e) => {
      if (e.isComposing || (!e.ctrlKey && !e.metaKey) || e.altKey) return
      const k = e.key.toLowerCase()
      if (k !== 'z' && k !== 'y') return
      e.preventDefault()
      e.stopPropagation()
      history(k === 'y' || e.shiftKey)
    }
    dialog.onclose = () => {
      if (!dialog.open) life.abort()
    }
    life.signal.addEventListener(
      'abort',
      () => {
        for (const node of dialog.querySelectorAll<HTMLElement>('button,select,input,textarea'))
          node.onclick = node.oninput = node.onblur = node.onchange = null
        dialog.onkeydown = dialog.onclose = null
        form.replaceChildren()
        last = undefined
      },
      { once: true },
    )
    draw(true)
    dialog.showModal()
    for (const node of dialog.querySelectorAll('.goods-work,.goods-desk,.goods-test')) node.scrollTop = 0
  }
  openers.set(s, open)
  button('goods-open').onclick = () => open()
}
