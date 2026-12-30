/** @file 右栏只写外观；画布下的切换和翻页只改变取景。 */
import { el, input, options, select, setText } from './dom.ts'
import type { ListKind } from './list-sample.ts'
import type { Session } from './state.ts'

export function listPanel(s: Session) {
  const { list } = s.sample
  const kind = select('list-source'),
    pick = select('list-entry'),
    page = input('list-note')
  kind.onchange = () => {
    list.reset(kind.value as ListKind)
    s.refresh(false)
  }
  pick.onchange = () => {
    list.index = Number(pick.value)
    list.page = 1
    s.refresh(false)
  }
  page.oninput = () => {
    list.page = page.valueAsNumber
    s.refresh(false)
  }
  return {
    draw() {
      const active = s.sample.part === 'list'
      el('list-preview').hidden = !active
      if (!active) return
      const personal = s.individual()
      if (personal && list.kind !== 'act') list.reset()
      kind.value = list.kind
      kind.disabled = personal
      el('list-preview-tip').hidden = list.kind !== 'act' || !s.role().actSet
    },
    preview() {
      if (s.sample.part !== 'list') return
      const key = JSON.stringify(list.names)
      if (pick.dataset.key !== key) {
        options(
          pick,
          list.names.map((_, i) => String(i)),
          (_, i) => i + 1 + ' · ' + list.names[i],
        )
        pick.dataset.key = key
      }
      pick.value = String(list.index)
      el('list-note-box').hidden = list.pages <= 1
      page.max = String(list.pages)
      page.value = String(list.page)
      const note = list.page + ' / ' + list.pages
      setText(el('list-note-text'), note)
      page.setAttribute('aria-valuetext', note)
    },
  }
}
