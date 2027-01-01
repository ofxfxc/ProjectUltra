/** @file 行动与状态的输入控件。稳定 DOM 节点保留焦点，数值只在合法时进入撤销记录。 */
import {
  actText,
  maxActFlags,
  actRanges,
  statusRanges,
  participants,
  exits,
  awareness,
  effects,
  type ActSpec,
  type StatusSpec,
} from '../project/act-set.ts'
import { channels, pulses, type Channel, type Write } from '../project/signals.ts'
import { flagFields } from './flag-fields.ts'
import { performers } from './performers.ts'
import { emptyWords } from '../project/speech.ts'
import type { Translation } from '../project/schema.ts'
import { el, input, select, options } from './dom.ts'
import { numeric } from './numeric.ts'
import type { Session } from './state.ts'

export type Modify<T> = (op: (row: T) => void, group?: string) => void
type Note = keyof typeof actText
type NumericField = keyof typeof actRanges | Exclude<keyof typeof statusRanges, 'turns'>

/** @brief 可选提示在所有语言清空后移除，锁定提示留空则使用对应语言的默认解释。 */
function phrase<T extends { name: Translation } & Partial<Record<Note, Translation>>>(
  s: Session,
  id: string,
  k: Note,
  edit: Modify<T>,
) {
  const node = el<HTMLInputElement | HTMLTextAreaElement>(id)
  node.maxLength = actText[k]
  node.oninput = () =>
    edit((row) => {
      const words = row[k] ?? emptyWords()
      words[s.draft.locale] = node.value
      const target: Partial<Record<Note, Translation>> = row
      if (k !== 'name' && k !== 'lockedHint' && !Object.values(words).some(Boolean)) delete target[k]
      else target[k] = words
    }, id)
  node.onblur = () => s.history.split()
  return (row: T) => {
    const text = row[k]?.[s.draft.locale] ?? ''
    if (node.value !== text) node.value = text
    node.lang = s.draft.locale
  }
}

function values<T extends NumericField>(
  s: Session,
  id: string,
  fields: readonly T[],
  edit: Modify<Partial<Record<T, number>>>,
) {
  const draws = fields.map((key) => {
    const field = numeric(s, id + '-' + key, (n, group) =>
      edit((row) => {
        if (n || key === 'cost' || key === 'mercy') row[key] = n
        else delete row[key]
      }, group),
    )
    const label = document.createElement('label')
    const title = document.createElement('span')
    title.dataset.t = 'actBook.' + key
    label.append(title, field.node)
    el(id + '-amounts').append(label)
    const ranges = { ...actRanges, ...statusRanges }
    return (row: Partial<Record<T, number>>) => field.draw(row[key] ?? 0, ranges[key])
  })
  return (row: Partial<Record<T, number>>) => draws.forEach((paint) => paint(row))
}

export function statusInputs(s: Session, edit: Modify<StatusSpec>) {
  const awake = select('state-awareness')
  awake.onchange = () =>
    edit((row) => {
      if (awake.value) row.awareness = awake.value as StatusSpec['awareness']
      else delete row.awareness
    })
  const seal = select('state-seal'),
    turns = select('state-turns')
  const title = phrase(s, 'state-name', 'name', edit)
  const numbers = values(s, 'state', ['attack', 'defense', 'shield', 'regen'] as const, edit)
  seal.onchange = () =>
    edit((row) => {
      if (seal.value) row.seal = seal.value as StatusSpec['seal']
      else delete row.seal
    })
  turns.onchange = () =>
    edit((row) => {
      row.turns = Number(turns.value)
    })
  const toggles = (['opening', 'harmful', 'pause'] as const).map((key) => {
    const node = input('state-' + key)
    node.onchange = () =>
      edit((row) => {
        if (node.checked) row[key] = true
        else delete row[key]
      })
    return (row: StatusSpec) => {
      node.checked = !!row[key]
    }
  })
  return (item: StatusSpec) => {
    title(item)
    numbers(item)
    toggles.forEach((draw) => draw(item))
    options(awake, ['', ...awareness], (_, i) =>
      s.tr(i ? `actBook.${awareness[i - 1]}` : 'actBook.auto'),
    )
    awake.value = item.awareness ?? ''
    options(seal, ['', ...exits], (_, i) => s.tr(i ? `actBook.${exits[i - 1]}` : 'actBook.none'))
    options(
      turns,
      Array.from({ length: statusRanges.turns[1] + 1 }, (_, i) => String(i)),
      (v, i) => (i ? v : s.tr('actBook.always')),
    )
    turns.value = String(item.turns)
    seal.value = item.seal ?? ''
  }
}

export function actInputs(s: Session, edit: Modify<ActSpec>) {
  const group = performers(s, edit)
  const send = select('act-write'),
    channel = select('act-channel')
  send.onchange = () =>
    edit((item) => {
      if (send.value === 'none') delete item.send
      else item.send = { channel: item.send?.channel ?? 'A', write: send.value as Write }
    })
  channel.onchange = () =>
    edit((item) => {
      if (item.send) item.send.channel = channel.value as Channel
    })
  const actor = select('act-actor'),
    needs = select('act-requires'),
    grey = input('act-grey')
  const labels = (['name', 'hint', 'message', 'lockedHint'] as const).map((k) =>
    phrase(s, 'act-' + k, k, edit),
  )
  const numbers = values(s, 'act', ['cost', 'mercy', 'fatigue', 'damage', 'heal'] as const, edit)
  actor.onchange = () =>
    edit((row) => {
      if (actor.value === 'any') delete row.actor
      else row.actor = participants[actor.selectedIndex]
      if (row.actor === 'group') row.group ??= [0]
      else delete row.group
    })
  needs.onchange = () =>
    edit((row) => {
      const n = Number(needs.value)
      if (n) row.requires = { status: Math.abs(n), ...(n < 0 && { absent: true as const }) }
      else {
        delete row.requires
        if (!row.tests?.length) delete row.lockedHint
      }
    })
  grey.onchange = () =>
    edit((row) => {
      if (grey.checked) row.lockedHint ??= emptyWords()
      else delete row.lockedHint
    })
  const changes = effects.map((k) => {
    const node = select('act-' + k)
    node.onchange = () =>
      edit((row) => {
        if (node.value) row[k] = Number(node.value)
        else delete row[k]
      })
    return (item: ActSpec, states: StatusSpec[], caption: (a: StatusSpec) => string) => {
      options(node, ['', ...states.map((a) => String(a.id))], (_, i) =>
        i ? caption(states[i - 1]) : s.tr('actBook.none'),
      )
      node.value = item[k] ? String(item[k]) : ''
    }
  })
  return (item: ActSpec, states: StatusSpec[]) => {
    labels.forEach((paint) => paint(item))
    numbers(item)
    options(actor, participants, (_, i) => s.tr(`actBook.${participants[i]}`))
    actor.value = item.actor ?? 'any'
    group(item)
    options(send, pulses, (_, i) => s.tr(`send.${pulses[i]}`))
    send.value = item.send?.write ?? 'none'
    options(channel, channels, s.channel)
    channel.value = item.send?.channel ?? 'A'
    channel.disabled = !item.send
    el('act-send-hint').hidden = !item.send
    const caption = (a: StatusSpec) => a.id + ' · ' + (a.name[s.draft.locale].trim() || '—')
    const choices = states.flatMap((a) => [String(a.id), String(-a.id)])
    options(needs, ['', ...choices], (v, i) =>
      i
        ? s.tr(Number(v) > 0 ? 'actBook.has' : 'actBook.absent') +
          ' · ' +
          caption(states[Math.floor((i - 1) / 2)])
        : s.tr('actBook.none'),
    )
    needs.value = item.requires ? String(item.requires.status * (item.requires.absent ? -1 : 1)) : ''
    needs.parentElement!.hidden = el('act-effects').hidden = !states.length
    el('act-create-state').hidden = !!states.length
    flagFields(s, 'act', item, maxActFlags, (op) =>
      edit((row) => {
        op(row)
        if (!row.requires && !row.tests?.length) delete row.lockedHint
      }),
    )
    el('act-gate').hidden = !item.requires && !item.tests?.length
    grey.checked = !!item.lockedHint
    el('act-locked').hidden = !grey.checked
    for (const draw of changes) draw(item, states, caption)
  }
}
