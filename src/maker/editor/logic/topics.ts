/** @file 消息名称、来源和类型的编辑控件。只允许通过验证的普通文本。 */
import {
  builtins,
  defaultName,
  nameLimit,
  isName,
  type Builtin,
  type Topic,
} from '../../project/logic/topics.ts'
import type { Fact, RoomRule } from '../../project/logic/model.ts'
import type { Session } from '../state.ts'
import type { Label } from '../labels.ts'
import { hint } from '../dom.ts'
import { part, type Controls } from './controls.ts'

export function eventTitle(tr: Session['tr'], key: Builtin) {
  const [group, outcome] = key.split('.')
  if (group === 'dialogue' || group === 'pursuit' || group === 'scene')
    return tr(('logic.' + key) as Label)
  if (group === 'battle') return tr('log.battle') + ' · ' + tr(('log.' + outcome) as Label)
  return tr(('logic.' + group) as Label) + ' · ' + tr(('trace.' + outcome) as Label)
}

export function messageField(
  c: Controls,
  s: Session,
  name: string,
  save: (v: string, group: string) => void,
  optional = false,
  key: 'name' | 'onDone' | 'onFail' = 'name',
) {
  const node = part('input')
  node.value = name
  node.maxLength = nameLimit
  node.spellcheck = false
  hint(node, s.tr('logic.msgHint'))
  let current = name
  const label = c.add(
    key,
    s.tr(key === 'name' ? (optional ? 'gesture.cue' : 'logic.msgName') : `logic.${key}`),
    node,
    'logic-ref',
  )
  const apply = () => {
    const text = node.value.normalize('NFC')
    const ok = isName(text) || (optional && text === '')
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
  const list = part('datalist')
  list.id = node.id + '-choices'
  node.setAttribute('list', list.id)
  label.append(list)
  function suggest(names: Iterable<string>, marker = false) {
    const keys = new Set(names)
    list.replaceChildren(
      ...[...keys]
        .filter(isName)
        .slice(0, 150)
        .map((v) => new Option(v, v)),
    )
    if (key === 'name')
      label.querySelector('span')!.textContent = s.tr(marker ? 'logic.markerName' : 'logic.msgName')
  }
  return { label, read: () => current, suggest }
}

export function eventField(
  c: Controls,
  s: Session,
  row: Extract<Fact, { type: 'heard' }>,
  change: (topic: Topic, group?: string) => void,
  rules: readonly RoomRule[] = s.page.logic ?? [],
) {
  const kind = row.topic.startsWith('msg.')
    ? 'message'
    : row.topic.startsWith('cue.')
      ? 'marker'
      : undefined
  const choices = ['message', 'marker', ...builtins] as const
  const names = () => {
    const tags = new Set<string>()
    for (const obj of s.page.pieces ?? [])
      for (const row of obj.speech ?? [])
        for (const { cue, sound } of row.reel?.tracks ?? []) {
          if (cue || sound) tags.add((cue ?? sound)!.normalize('NFC'))
        }
    for (const source of s.draft.art?.sources ?? []) {
      for (const clip of Object.values(source.asset.clips))
        for (const frame of clip.frames) {
          if (frame.cue) tags.add(frame.cue.normalize('NFC'))
        }
    }
    for (const p of s.page.paths ?? []) for (const v of p.points) if (v.cue) tags.add(v.cue)
    for (const rule of s.page.logic ?? [])
      for (const order of rule.actions) if (order.type === 'gesture' && order.cue) tags.add(order.cue)
    return tags
  }
  function display(v: (typeof choices)[number]) {
    field.label.hidden = v !== 'message' && v !== 'marker'
    if (v === 'marker') field.suggest(names(), true)
    else
      field.suggest(
        rules.flatMap((r) =>
          r.actions.flatMap((a) => [
            a.type === 'broadcast' ? a.name : '',
            a.onDone ?? '',
            a.onFail ?? '',
          ]),
        ),
      )
  }
  const tip = part('small', 'logic-event-note')
  function explain(v: Topic) {
    const owner = v.startsWith('cue.')
      ? 'logic.markerTip'
      : v.startsWith('scene.')
        ? 'logic.sceneTip'
        : v.startsWith('msg.')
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
    kind ?? (row.topic as Builtin),
    (v) =>
      v === 'marker'
        ? s.tr('logic.marker')
        : v === 'message'
          ? s.tr('logic.message')
          : eventTitle(s.tr, v),
    (v) => {
      display(v)
      const topic: Topic =
        v === 'marker' ? `cue.${field.read()}` : v === 'message' ? `msg.${field.read()}` : v
      explain(topic)
      change(topic)
    },
    'logic-event',
  )
  const field = messageField(c, s, kind ? row.topic.slice(4) : defaultName, (v, g) => {
    if (select.value === 'message') change(`msg.${v}`, g)
    if (select.value === 'marker') change(`cue.${v}`, g)
  })
  display(kind ?? (row.topic as Builtin))
  explain(row.topic)
  return tip
}
