/** @file 每位对手的行动页。草稿只记录作者配置，列表位置与临时预览条件均留在当前会话。 */
import { gateUsing } from '../project/phases.ts'
import { deleteActRow, insertActRow, ruleUsing, shiftActRow, type ActList } from '../act-book.ts'
import {
  expandActs,
  maxActions,
  maxStatuses,
  usedStatus,
  type ActSpec,
  type StatusSpec,
} from '../project/act-set.ts'
import { findRole } from '../project/members.ts'
import { button, input, select, el, options, setText, hint } from './dom.ts'
import { statusInputs, actInputs, type Modify } from './act-inputs.ts'
import type { Session } from './state.ts'
import type { RulePanel } from './rules.ts'

export function actPanel(s: Session, rules: RulePanel, focusGate: (i: number) => void) {
  const sheet = el<HTMLDetailsElement>('act-book')
  const entry = select('act-entry'),
    previous = button('act-earlier'),
    next = button('act-later')
  const follow = button('act-ref'),
    meet = input('act-meet')
  const selected = { actions: 1, statuses: 1 }
  let tab: ActList = 'actions'
  let owner = s.foe
  const selectTab = (key: ActList) => {
    tab = key
    s.history.split()
    s.refresh(false)
  }
  button('act-actions').onclick = () => selectTab('actions')
  button('act-statuses').onclick = () => selectTab('statuses')
  const changeAct: Modify<ActSpec> = (op, group) =>
    s.edit((d) => {
      const item = s.role(d).actSet?.actions.find((a) => a.id === selected.actions)
      if (item) op(item)
    }, group)
  const changeStatus: Modify<StatusSpec> = (op, group) =>
    s.edit((d) => {
      const item = s.role(d).actSet?.statuses.find((a) => a.id === selected.statuses)
      if (item) op(item)
    }, group)
  const act = actInputs(s, changeAct),
    status = statusInputs(s, changeStatus)
  function insert(copy = false) {
    s.edit((d) => {
      const set = s.role(d).actSet
      if (!set) return
      const id = insertActRow(set, tab, copy ? selected[tab] : undefined)
      if (id) selected[tab] = id
    })
  }
  function move(step: -1 | 1) {
    s.edit((d) => {
      const set = s.role(d).actSet
      if (set) shiftActRow(set, tab, selected[tab], step)
    })
  }
  previous.onclick = () => move(-1)
  next.onclick = () => move(1)
  button('act-enable').onclick = () =>
    s.edit((d) => {
      const role = s.role(d)
      role.actSet ??= expandActs(role)
      tab = 'actions'
      selected.actions = role.actSet.actions[0].id
    })
  button('act-create-state').onclick = () => {
    tab = 'statuses'
    insert()
  }
  button('act-add').onclick = () => insert()
  button('act-copy').onclick = () => insert(true)
  button('act-delete').onclick = () =>
    s.edit((d) => {
      const list = s.role(d).actSet?.[tab]
      if (!list) return
      const index = list.findIndex((a) => a.id === selected[tab])
      if (deleteActRow(d, s.foe, tab, selected[tab]))
        selected[tab] = list[Math.max(0, index - 1)]?.id ?? 1
    })
  button('act-default').onclick = () =>
    s.edit((d) => {
      if (!ruleUsing(d, s.foe) && gateUsing(s.role(d)) < 0) delete s.role(d).actSet
    })
  entry.onchange = () => {
    selected[tab] = Number(entry.value)
    s.history.split()
    s.refresh(false)
  }
  sheet.ontoggle = () => {
    if (s.pane === 'battle' && !document.body.hasAttribute('data-live')) s.refresh(false)
  }
  meet.checked = true
  meet.onchange = () => s.refresh(false)
  return () => {
    const role = s.role(),
      set = role.actSet,
      { tr } = s
    if (owner !== s.foe) {
      owner = s.foe
      selected.actions = set?.actions[0]?.id ?? 1
      selected.statuses = set?.statuses[0]?.id ?? 1
    }
    el('act-basic').hidden = el('act-intro').hidden = !!set
    el('act-advanced').hidden = !set
    s.sample.action = undefined
    setText(
      el('act-stats'),
      set
        ? 'ACT ×' + set.actions.length + ' · ' + tr('actBook.statusShort') + ' ×' + set.statuses.length
        : '',
    )
    if (!set) return
    const editing = tab === 'actions'
    const rows = set[tab],
      full = rows.length >= (editing ? maxActions : maxStatuses)
    const index = Math.max(
      0,
      rows.findIndex((x) => x.id === selected[tab]),
    )
    const item = rows[index]
    button('act-actions').setAttribute('aria-pressed', String(editing))
    button('act-statuses').setAttribute('aria-pressed', String(!editing))
    el('act-none').hidden = !!item
    entry.parentElement!.hidden = !item
    button('act-copy').hidden = button('act-delete').hidden = !item
    setText(button('act-add'), tr(editing ? 'actBook.addAct' : 'actBook.addStatus'))
    button('act-copy').disabled = button('act-add').disabled = full
    el('act-info').hidden = !editing
    el('state-info').hidden = editing || !item
    const referenced = ruleUsing(s.draft, s.foe)
    const linked = gateUsing(role)
    button('act-default').disabled = !!referenced || linked >= 0
    hint(
      button('act-default'),
      tr('actBook.default') +
        (referenced
          ? ' · ' + tr('actBook.ruleUse') + ' ' + referenced.rule
          : linked >= 0
            ? ' · ' + tr('gate.use') + ' ' + (linked + 1)
            : ''),
    )
    follow.hidden = true
    if (!item) return
    selected[tab] = item.id
    options(
      entry,
      rows.map((x) => String(x.id)),
      (_, i) => rows[i].id + ' · ' + (rows[i].name[s.draft.locale].trim() || '—'),
    )
    entry.value = String(item.id)
    previous.disabled = index === 0
    next.disabled = index === rows.length - 1
    const ref = ruleUsing(s.draft, s.foe, tab, item.id)
    const used = editing ? -1 : usedStatus(set, item.id)
    const gate = editing ? -1 : gateUsing(role, item.id)
    follow.hidden = !ref && used < 0 && gate < 0
    if (used >= 0) {
      const a = set.actions[used]
      setText(follow, tr('actBook.actionUse') + ' → ' + a.id + ' · ' + (a.name[s.draft.locale] || '—'))
      follow.onclick = () => {
        selected.actions = a.id
        selectTab('actions')
      }
    } else if (gate >= 0) {
      setText(follow, tr('gate.use') + ' · ' + (gate + 1) + ' → ' + (gate + 2))
      follow.onclick = () => focusGate(gate)
    } else if (ref) {
      const who = findRole(s.draft, ref.key)
      setText(
        follow,
        tr('actBook.ruleUse') +
          ' → ' +
          (who?.lines[s.draft.locale].moth || '—') +
          ' · ' +
          tr('rule.title') +
          ' ' +
          ref.rule,
      )
      follow.onclick = () => {
        const i = who?.tactics?.rules.findIndex((r) => r.id === ref.rule) ?? 0
        rules.focus(ref.key, Math.max(0, i))
        select('rule').focus()
      }
    }
    button('act-delete').disabled = !!ref || gate >= 0 || used >= 0 || (editing && rows.length === 1)
    if (editing) act(set.actions[index], set.statuses)
    else status(set.statuses[index])
    if (sheet.open && !el('enemy-sheet').hidden && s.pane === 'battle')
      s.sample.action = { list: tab, id: item.id, meet: meet.checked }
  }
}
