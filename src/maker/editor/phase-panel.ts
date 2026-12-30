/** @file 角色的阶段表。试看片仅切换取景状态，不推进战斗或改变配置。 */
import { canInsertGate, insertGate, deleteGate, gateRange } from '../phase-book.ts'
import { maxGates, maxPhaseTurns, type Gate } from '../project/phases.ts'
import { button, el, input, options, select, setText } from './dom.ts'
import { numeric } from './numeric.ts'
import type { Session } from './state.ts'

/** @brief 同一轨道上标出所有门槛，并突出从上一段到当前段的区间。 */
function track(id: 'hp' | 'mercy', gates: Gate[], max: number, index: number) {
  const at = (i: number) => (100 * (i < 0 ? (id === 'hp' ? max : 0) : gates[i][id])) / max
  const span = document.createElement('i')
  span.style.left = Math.min(at(index - 1), at(index)) + '%'
  span.style.width = Math.abs(at(index - 1) - at(index)) + '%'
  const marks = gates.map((_, i) => {
    const mark = document.createElement('b')
    mark.classList.toggle('on', i === index)
    mark.style.left = at(i) + '%'
    return mark
  })
  el('gate-' + id + '-track').replaceChildren(span, ...marks)
}

export function phasePanel(s: Session) {
  let owner = '',
    index = 0
  const sheet = el<HTMLDetailsElement>('gate-book'),
    entry = select('gate-entry'),
    timer = input('gate-timer')
  function update(fn: (gate: Gate) => void, group?: string) {
    s.edit((d) => {
      const gate = s.role(d).gates?.[index]
      if (gate) fn(gate)
    }, group)
  }
  function field(key: 'hp' | 'mercy' | 'rounds' | 'timeout') {
    const id = 'gate-' + key
    const control = numeric(s, id, (n, group) => update((g) => (g[key] = n), group))
    el(id + '-box').append(control.node)
    return control.draw
  }
  const hp = field('hp'),
    mercy = field('mercy'),
    rounds = field('rounds'),
    timeout = field('timeout')
  const add = button('gate-add'),
    insert = button('gate-insert'),
    remove = button('gate-delete')
  const after = input('gate-after')
  after.onchange = () => s.refresh(false)
  sheet.ontoggle = () => {
    if (s.pane === 'battle' && !document.body.hasAttribute('data-live')) s.refresh(false)
  }
  function split(i: number) {
    s.edit((d) => {
      if (insertGate(s.role(d), i)) index = i
    })
  }
  add.onclick = () => split(s.role().gates?.length ?? 0)
  insert.onclick = () => split(index)
  remove.onclick = () => s.edit((d) => deleteGate(s.role(d), index))
  timer.onchange = () =>
    update((g) => {
      if (timer.checked) g.timeout = Math.min(maxPhaseTurns, g.rounds + 2)
      else delete g.timeout
    })
  for (const key of ['dispel', 'apply'] as const) {
    const node = select('gate-' + key)
    node.onchange = () =>
      update((g) => {
        if (node.value) g[key] = Number(node.value)
        else delete g[key]
      })
  }
  function choose(i: number) {
    index = i
    s.history.split()
    s.refresh(false)
  }
  entry.onchange = () => choose(Number(entry.value))
  button('gate-preview').onclick = () => {
    const gate = s.role().gates?.[index]
    if (!gate) return
    s.sample.part = 'target'
    s.sample.phase = index + Number(after.checked)
    s.sample.remaining = gate.hp
    s.sample.at.target = gate.mercy
    s.sample.tired = false
    s.sample.sealed = false
    s.pane = 'look'
    s.history.split()
    s.refresh(true)
    select('look-phase').focus()
  }
  function draw() {
    const role = s.role(),
      gates = role.gates ?? [],
      n = gates.length,
      { tr } = s
    s.sample.transition = undefined
    if (s.foe !== owner) {
      after.checked = false
      owner = s.foe
      index = 0
    }
    index = Math.max(0, Math.min(index, n - 1))
    el('gate-fields').hidden = insert.hidden = remove.hidden = n === 0
    setText(el('gate-count'), n ? tr('gate.counter') + ' ×' + (n + 1) : '')
    setText(add, tr(n ? 'gate.add' : 'gate.first'))
    add.disabled = !canInsertGate(role, n)
    insert.disabled = !canInsertGate(role, index)
    el('gate-full').hidden = n === maxGates || !n || (!add.disabled && !insert.disabled)
    if (!n) return
    options(
      entry,
      gates.map((_, i) => String(i)),
      (_, i) => i + 1 + ' → ' + (i + 2) + '　' + gates[i].hp + ' HP · ' + gates[i].mercy + '%',
    )
    entry.value = String(index)
    const gate = gates[index],
      bounds = gateRange(role, index)
    if (sheet.open && !el('enemy-sheet').hidden && s.pane === 'battle' && !s.sample.action)
      s.sample.transition = {
        phase: index + Number(after.checked),
        hp: gate.hp,
        mercy: gate.mercy,
        after: after.checked,
      }
    hp(gate.hp, bounds.hp)
    mercy(gate.mercy, bounds.mercy)
    rounds(gate.rounds, [1, gate.timeout ?? maxPhaseTurns])
    timer.checked = gate.timeout !== undefined
    el('gate-timeout-box').hidden = !timer.checked
    timeout(gate.timeout ?? gate.rounds, [gate.rounds, maxPhaseTurns])
    track('hp', gates, role.hp, index)
    track('mercy', gates, 100, index)
    const list = role.actSet?.statuses ?? []
    el('gate-status').hidden = !list.length
    for (const key of ['dispel', 'apply'] as const) {
      const node = select('gate-' + key)
      options(node, ['', ...list.map((x) => String(x.id))], (id, i) =>
        i ? id + ' · ' + (list[i - 1].name[s.draft.locale] || '—') : tr('actBook.none'),
      )
      node.value = String(gate[key] ?? '')
    }
  }
  return {
    draw,
    focus(i: number) {
      sheet.open = true
      owner = s.foe
      choose(i)
      entry.focus()
    },
  }
}
