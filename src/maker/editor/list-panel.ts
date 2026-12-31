/** @file 右栏只写外观；画布下的切换和翻页只改变取景。 */
import { compileCrew } from '../project/crew/cast.ts'
import { crewName, seats } from '../project/crew/model.ts'
import { el, input, options, select, setText } from './dom.ts'
import type { ListKind } from './list-sample.ts'
import type { Session } from './state.ts'

export function listPanel(s: Session) {
  const { list } = s.sample
  const kind = select('list-source'),
    pick = select('list-entry'),
    page = input('list-note')
  const box = el('list-preview')
  let drawn: { kind: ListKind; draft: Session['draft']; who: string; entry: number } | undefined
  const caster = select('list-caster')
  caster.onchange = () => {
    list.caster = Number(caster.value)
    list.reset('magic')
    s.refresh(false)
  }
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
      box.hidden = !active
      if (!active) return
      const personal = s.individual()
      const casters = compileCrew(s.draft).flatMap((h, i) => (h.skills.length ? [String(i)] : []))
      if ((personal && list.kind !== 'act') || (list.kind === 'magic' && !casters.length)) list.reset()
      kind.options[1].disabled = !casters.length
      caster.parentElement!.hidden = list.kind !== 'magic' || casters.length < 2
      if (list.kind === 'magic') {
        if (!casters.includes(String(list.caster))) list.caster = Number(casters[0])
        options(
          caster,
          casters,
          (v) =>
            Number(v) + 1 + ' · ' + (crewName(s.draft, Number(v), s.draft.locale) || seats[Number(v)]),
        )
        caster.value = String(list.caster)
      }
      // 选项和说明页数由下一次战斗画面生成。刷新期间不能误选旧菜单。
      box.setAttribute('aria-busy', 'true')
      const stale = drawn?.draft !== s.draft || drawn.who !== s.foe || drawn.kind !== list.kind
      pick.disabled = stale
      page.disabled = stale || drawn?.entry !== list.index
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
      drawn = { kind: list.kind, draft: s.draft, who: s.foe, entry: list.index }
      pick.disabled = !list.names.length
      page.disabled = false
      el('list-note-box').hidden = list.pages <= 1
      page.max = String(list.pages)
      page.value = String(list.page)
      const note = list.page + ' / ' + list.pages
      setText(el('list-note-text'), note)
      page.setAttribute('aria-valuetext', note)
      box.setAttribute('aria-busy', 'false')
    },
  }
}
