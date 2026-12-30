/** @file 消息名称、来源和类型的编辑控件。只允许通过验证的普通文本。 */
import {
  builtins,
  defaultName,
  nameLimit,
  isName,
  type Builtin,
  type Topic,
} from '../../project/logic/topics.ts'
import type { Fact } from '../../project/logic/model.ts'
import type { Session } from '../state.ts'
import type { Label } from '../labels.ts'
import { hint } from '../dom.ts'
import { part, type Controls } from './controls.ts'

export function eventTitle(tr: Session['tr'], key: Builtin) {
  const [group, outcome] = key.split('.')
  if (group === 'dialogue' || group === 'pursuit') return tr(('logic.' + key) as Label)
  if (group === 'battle') return tr('log.battle') + ' · ' + tr(('log.' + outcome) as Label)
  return tr(('logic.' + group) as Label) + ' · ' + tr(('trace.' + outcome) as Label)
}

export function messageField(
  c: Controls,
  s: Session,
  name: string,
  save: (v: string, group: string) => void,
) {
  const node = part('input')
  node.value = name
  node.maxLength = nameLimit
  node.spellcheck = false
  hint(node, s.tr('logic.msgHint'))
  let current = name
  const label = c.add('name', s.tr('logic.msgName'), node, 'logic-ref')
  const apply = () => {
    const text = node.value.normalize('NFC')
    const ok = isName(text)
    node.setAttribute('aria-invalid', String(!ok))
    if (ok && current !== text) {
      current = text
      save(text, node.id)
    }
  }
  node.oninput = (e) => {
    if (!(e instanceof InputEvent && e.isComposing)) apply()
  }
  node.onblur = () => {
    apply()
    node.value = current
    node.removeAttribute('aria-invalid')
    c.split()
  }
  return { label, read: () => current }
}

export function eventField(
  c: Controls,
  s: Session,
  row: Extract<Fact, { type: 'heard' }>,
  change: (topic: Topic, group?: string) => void,
) {
  const custom = row.topic.startsWith('msg.')
  const choices = ['message', ...builtins] as const
  const tip = part('small', 'logic-event-note')
  function explain(v: Topic) {
    const owner = v.startsWith('msg.')
      ? 'logic.signalTip'
      : v.startsWith('battle.')
        ? 'logic.ownerTip'
        : /^(pickup|drop)\./.test(v)
          ? 'logic.itemTip'
          : undefined
    tip.textContent = [s.tr('logic.heardTip'), ...(owner ? [s.tr(owner)] : [])].join(' ')
  }
  const select = c.select(
    'event',
    s.tr('logic.event'),
    choices,
    custom ? 'message' : (row.topic as Builtin),
    (v) => (v === 'message' ? s.tr('logic.message') : eventTitle(s.tr, v)),
    (v) => {
      field.label.hidden = v !== 'message'
      const topic: Topic = v === 'message' ? `msg.${field.read()}` : v
      explain(topic)
      change(topic)
    },
    'logic-event',
  )
  const field = messageField(c, s, custom ? row.topic.slice(4) : defaultName, (v, g) => {
    if (select.value === 'message') change(`msg.${v}`, g)
  })
  field.label.hidden = !custom
  explain(row.topic)
  return tip
}
