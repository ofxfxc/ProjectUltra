/** @file 共享状态。保留到解除、受击吸收、持续伤害和敌方行动限制彼此独立。 */
import { statusRanges, awareness, exits, actText } from '../../project/act-set.ts'
import { part } from '../inputs.ts'
import { fields, caption, icon, elements, type Form } from './widgets.ts'
import { el } from '../dom.ts'

export function statusForm(ui: Form) {
  const { book: b, tr, locale, draw } = ui,
    s = b.status
  const host = el('crew-form')
  if (!s) {
    host.append(part('p', 'crew-empty', tr('crew.emptyStates')))
    return
  }
  const { word, number, list, tick } = fields(ui)
  const value = (k: keyof typeof statusRanges) =>
    number(k, tr(`actBook.${k}`), s[k] ?? 0, statusRanges[k], (v, g) =>
      b.editStatus((s) => {
        s[k] = v
      }, g),
    )
  const toggle = (k: 'pause' | 'harmful') =>
    tick(k, tr(`actBook.${k}`), !!s[k], (v) =>
      b.editStatus((s) => {
        if (v) s[k] = true
        else delete s[k]
      }),
    )
  const turns = list(
    'turns',
    tr('actBook.turns'),
    Array.from({ length: statusRanges.turns[1] + 1 }, (_, i) => String(i)),
    String(s.turns),
    (v) => (v === '0' ? tr('actBook.always') : v),
    (v) => b.editStatus((s) => (s.turns = Number(v))),
  )
  const alertness = list(
    'awareness',
    tr('actBook.awareness'),
    ['', ...awareness] as const,
    s.awareness ?? '',
    (v) => tr(v ? `actBook.${v}` : 'actBook.auto'),
    (v) =>
      b.editStatus((s) => {
        if (v) s.awareness = v
        else delete s.awareness
      }),
  )
  const seal = list(
    'seal',
    tr('actBook.seal'),
    ['', ...exits] as const,
    s.seal ?? '',
    (v) => tr(v ? `actBook.${v}` : 'actBook.none'),
    (v) =>
      b.editStatus((s) => {
        if (v) s.seal = v
        else delete s.seal
      }),
  )
  host.append(
    word('name', 'crew.statusName', s.name[locale], actText.name, (v) =>
      b.editStatus((s) => (s.name[locale] = v), 'status-name'),
    ),
    elements(turns, value('shield')),
    elements(value('attack'), value('defense'), value('regen')),
    toggle('harmful'),
    elements(alertness, seal),
    toggle('pause'),
    part('small', '', tr('actBook.pauseNote')),
    part('h3', '', tr('crew.links')),
  )
  const links = part('div', 'crew-row')
  for (const spell of b.references) {
    const name = caption(spell, locale)
    links.append(
      icon('link-' + spell.id, name, name, () => {
        b.pick('spell', spell.id)
        draw(true, 'crew-name')
      }),
    )
  }
  if (!links.childElementCount) links.append(part('small', '', tr('crew.off')))
  host.append(links)
}
