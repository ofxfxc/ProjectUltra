/** @file 队伍与魔法窗口。表单、演出与临时输入跟随本次打开的生命周期。 */
import { maxSpells, seats } from '../../project/crew/model.ts'
import { maxStatuses } from '../../project/act-set.ts'
import type { Locale } from '../../project/draft.ts'
import type { Session } from '../state.ts'
import { button, el, hint, options, select, setText } from '../dom.ts'
import { part } from '../inputs.ts'
import { CrewBook, tabs } from './book.ts'
import { caption, type Form } from './widgets.ts'
import { memberForm } from './member.ts'
import { spellForm } from './spell.ts'
import { statusForm } from './status.ts'
import { crewScreen } from './screen.ts'

function roster(ui: Form) {
  const { book: b, locale } = ui
  const host = el('crew-seats')
  host.style.setProperty('--crew-count', String(b.crew.count))
  while (host.children.length > b.crew.count) host.lastElementChild!.remove()
  for (let i = 0; i < b.crew.count; i++) {
    const m = b.crew.members[i]
    let node = host.children[i] as HTMLButtonElement | undefined
    if (!node) {
      node = part('button')
      node.id = 'crew-seat-' + i
      node.append(part('strong'), part('small'))
      node.onclick = () => {
        b.focus(i)
        ui.draw(false)
      }
      host.append(node)
    }
    const name = i + 1 + ' · ' + (b.name(i, locale).trim() || '—')
    node.setAttribute('aria-pressed', String(i === b.seat))
    node.title = name
    setText(node.children[0] as HTMLElement, name)
    setText(node.children[1] as HTMLElement, 'HP ' + m.hp)
  }
}
function index(ui: Form) {
  const { tr, book: b, locale } = ui
  const listed = b.tab !== 'member'
  el('crew-manage').hidden = !listed
  if (!listed) return
  const spells = b.tab === 'spell'
  const list = spells ? b.crew.spells : b.crew.statuses
  const available = list.length < (spells ? maxSpells : maxStatuses)
  const add = button('crew-add'),
    pick = select('crew-pick')
  options(
    pick,
    list.map((row) => String(row.id)),
    (_, i) => caption(list[i], locale),
  )
  pick.value = String((spells ? b.spell : b.status)?.id ?? 0)
  pick.disabled = !list.length
  hint(pick, tr(spells ? 'crew.spell' : 'crew.status'))
  pick.title = pick.selectedOptions[0]?.text ?? pick.title
  setText(add, tr(spells ? 'crew.newSpell' : 'crew.newStatus'))
  add.disabled = !available
  button('crew-copy').disabled = !available || !list.length
  button('crew-remove').disabled = !list.length || (!spells && b.references.length > 0)
}

export function crewPanel(s: Session, settle: () => void) {
  const dialog = el<HTMLDialogElement>('crew-dialog')
  let current: AbortController | undefined
  function open() {
    if (dialog.open) return
    settle()
    current?.abort()
    const life = (current = new AbortController()),
      { signal } = life
    const b = new CrewBook(s.draft),
      { tr } = s
    const ui: Form = { book: b, tr, locale: s.draft.locale, update, draw }
    const screen = crewScreen(s, ui, signal)
    const count = select('crew-count'),
      locale = select('crew-locale')
    const error = button('crew-error'),
      apply = button('crew-apply')
    const undo = button('crew-undo'),
      redo = button('crew-redo')
    const form = el('crew-form')
    function update() {
      const issue = b.issue
      apply.disabled = !!issue
      error.hidden = !issue
      if (issue) setText(error, '#' + issue.id + ' · ' + tr(`crew.${issue.reason}`))
      undo.disabled = !b.canUndo
      redo.disabled = !b.canRedo
      count.value = String(b.crew.count)
      roster(ui)
      index(ui)
      screen.update()
    }
    function draw(top = false, focus?: string) {
      const scroll = el('crew-scroll')
      const pos = scroll.scrollTop
      for (const tab of tabs) button('crew-' + tab).setAttribute('aria-pressed', String(tab === b.tab))
      form.replaceChildren()
      const make = { member: memberForm, spell: spellForm, status: statusForm }
      make[b.tab](ui)
      update()
      scroll.scrollTop = top ? 0 : pos
      if (focus) document.getElementById(focus)?.focus()
    }
    function history(back = false) {
      const focus = document.activeElement?.id
      if (b.undo(back)) draw(false, focus)
    }
    options(
      count,
      seats.map((_, i) => String(i + 1)),
      (v) => v,
    )
    count.onchange = () => {
      b.resize(Number(count.value))
      draw()
    }
    locale.value = ui.locale
    locale.onchange = () => {
      b.split()
      ui.locale = locale.value as Locale
      screen.locale()
      draw()
    }
    for (const tab of tabs)
      button('crew-' + tab).onclick = () => {
        b.pick(tab)
        draw(true)
      }
    error.onclick = () => {
      if (b.issue) {
        b.pick('spell', b.issue.id)
        draw(true, 'crew-name')
      }
    }
    undo.onclick = () => history()
    redo.onclick = () => history(true)
    const pick = select('crew-pick')
    pick.onchange = () => {
      b.pick(b.tab, Number(pick.value))
      draw(true)
    }
    function add(copy = false) {
      const ok = b.tab === 'spell' ? b.addSpell(copy) : b.addStatus(copy)
      if (ok) draw(true, 'crew-name')
    }
    button('crew-add').onclick = () => add()
    button('crew-copy').onclick = () => add(true)
    button('crew-remove').onclick = () => {
      if (b.tab === 'spell' ? b.dropSpell() : b.dropStatus()) draw(true, 'crew-add')
    }
    button('crew-cancel').onclick = () => dialog.close()
    apply.onclick = () => {
      if (b.issue) return
      try {
        s.edit((d) => b.save(d))
        dialog.close()
      } catch (e) {
        error.hidden = false
        setText(error, e instanceof Error ? e.message : String(e))
      }
    }
    dialog.onkeydown = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing) return
      const k = e.key.toLowerCase()
      if (k !== 'z' && k !== 'y') return
      e.preventDefault()
      e.stopPropagation()
      history(k === 'y' || e.shiftKey)
    }
    dialog.onclose = () => {
      if (!dialog.open) life.abort()
    }
    signal.addEventListener(
      'abort',
      () => {
        for (const node of dialog.querySelectorAll<HTMLElement>('button,select,input'))
          node.onclick = node.onblur = node.oninput = node.onchange = null
        form.replaceChildren()
        el('crew-seats').replaceChildren()
        dialog.onkeydown = dialog.onclose = null
        current = undefined
      },
      { once: true },
    )
    draw(true)
    dialog.showModal()
    for (const node of dialog.querySelectorAll('.crew-work,.crew-studio,.crew-right')) node.scrollTop = 0
  }
  button('crew-open').onclick = button('crew-combat').onclick = open
}
