/** @file 魔法定义与习得者。队员、目标和每人菜单顺序分别保存。 */
import { actRanges, actText, maxStatuses } from '../../project/act-set.ts'
import { schools } from '../../project/crew/model.ts'
import { emptyWords } from '../../project/speech.ts'
import { part } from '../inputs.ts'
import { fields, caption, icon, elements, type Form } from './widgets.ts'
import { el } from '../dom.ts'

/** @brief 编辑共享法术，切换作用对象时只展示能参与结算的效果。 */
export function spellForm(ui: Form) {
  const { book: b, tr, locale, draw } = ui,
    s = b.spell
  const host = el('crew-form')
  if (!s) {
    host.append(part('p', 'crew-empty', tr('crew.emptyBook')))
    return
  }
  const { word, number, list, tick } = fields(ui)
  const value = (k: keyof typeof actRanges) =>
    number(k, k === 'heal' ? tr('crew.heal') : tr(`actBook.${k}`), s[k] ?? 0, actRanges[k], (v, g) =>
      b.editSpell((s) => {
        s[k] = v
      }, g),
    )
  const toggle = (k: 'freeze' | 'cleanse' | 'all') =>
    tick(k, tr(`crew.${k}`), !!s[k], (v) =>
      b.editSpell((s) => {
        if (v) s[k] = true
        else delete s[k]
      }),
    )
  const group = part('div', 'crew-flags')
  group.append(toggle('all'))
  if (s.side !== 'pacify') group.append(toggle(s.side === 'party' ? 'cleanse' : 'freeze'))
  const school = list(
    'side',
    tr('crew.side'),
    schools,
    s.side,
    (k) => tr(`crew.${k}`),
    (v) => {
      b.side(v)
      draw(false, 'crew-side')
    },
  )
  const name = word('name', 'crew.spellName', s.name[locale], actText.name, (v) =>
    b.editSpell((s) => (s.name[locale] = v), 'spell-name'),
  )
  const hint = word(
    'hint',
    'crew.spellHint',
    s.hint?.[locale] ?? '',
    actText.hint,
    (v) =>
      b.editSpell((s) => {
        s.hint ??= emptyWords()
        s.hint[locale] = v
        if (!Object.values(s.hint).some(Boolean)) delete s.hint
      }, 'spell-hint'),
    tr('crew.noHint'),
  )
  host.append(elements(name, value('cost')), hint, school, group)
  if (s.side !== 'pacify') {
    host.append(
      s.side === 'party' ? value('heal') : elements(value('damage'), value('mercy'), value('fatigue')),
    )
    const ref = (k: 'apply' | 'dispel') => {
      const states = b.crew.statuses
      return list(
        'ref-' + k,
        tr(`crew.${k}`),
        ['', ...states.map((r) => String(r.id))],
        s[k] ? String(s[k]) : '',
        (v) => (v ? caption(states.find((r) => r.id === Number(v))!, locale) : tr('actBook.none')),
        (v) =>
          b.editSpell((s) => {
            if (v) s[k] = Number(v)
            else delete s[k]
          }),
      )
    }
    const add = icon(
      'make-status',
      tr('crew.newStatus'),
      tr('crew.newStatus'),
      () => {
        b.addStatus()
        draw(true, 'crew-name')
      },
      b.crew.statuses.length >= maxStatuses,
    )
    if (b.crew.statuses.length) host.append(elements(ref('apply'), ref('dispel')))
    host.append(add)
  }
  const who = part('div', 'crew-flags')
  for (let i = 0; i < b.crew.count; i++) {
    who.append(
      tick(
        'learn-' + i,
        i + 1 + ' · ' + (b.name(i, locale).trim() || '—'),
        b.crew.members[i].spells.includes(s.id),
        (v) => b.learn(i, s.id, v),
      ),
    )
  }
  host.append(part('h3', '', tr('crew.learners')), who)
}
