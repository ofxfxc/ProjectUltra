/** @file 席位属性、习得列表和个人技能排序。先学先显示，移动只影响当前人。 */
import { memberLimits, maxSpells } from '../../project/crew/model.ts'
import { textLimits } from '../../project/limits.ts'
import { part } from '../inputs.ts'
import { fields, caption, icon, elements, type Form } from './widgets.ts'
import { el } from '../dom.ts'
export function memberForm(ui: Form) {
  const { book: b, tr, locale, draw } = ui,
    m = b.member
  const { word, number, tick } = fields(ui)
  const host = el('crew-form')
  const value = (k: keyof typeof memberLimits) =>
    number(k, k === 'hp' ? 'HP' : tr(`crew.${k}`), m[k] ?? 0, memberLimits[k], (v, g) =>
      b.change((m) => {
        m[k] = v
      }, g),
    )
  host.append(
    word('name', 'crew.memberName', b.name(b.seat, locale), textLimits.hero, (v) => b.rename(locale, v)),
    elements(value('hp'), value('attack'), value('defense')),
    part('h3', '', tr('crew.graze')),
    elements(value('reach'), value('tp'), value('time')),
    part('h3', '', tr('crew.order')),
    tick('support', tr('crew.support'), !!m.support, (v) =>
      b.change((m) => {
        if (v) m.support = true
        else delete m.support
      }),
    ),
  )
  const learned = part('div', 'crew-learned')
  for (const [i, id] of m.spells.entries()) {
    const s = b.crew.spells.find((r) => r.id === id)!
    const line = part('div', 'crew-known')
    const edit = icon(
      'edit-' + id,
      tr('crew.editSpell') + ' · ' + caption(s, locale),
      caption(s, locale),
      () => {
        b.pick('spell', id)
        draw(true, 'crew-name')
      },
    )
    const move = (step: -1 | 1) => {
      b.move(id, step)
      draw(false, 'crew-edit-' + id)
    }
    line.append(
      edit,
      part('small', '', s.cost + ' TP'),
      icon('up-' + id, tr('crew.up'), '↑', () => move(-1), i === 0),
      icon('down-' + id, tr('crew.down'), '↓', () => move(1), i === m.spells.length - 1),
      icon('forget-' + id, tr('crew.forget'), '×', () => {
        b.learn(b.seat, id, false)
        draw(false, 'crew-learn')
      }),
    )
    learned.append(line)
  }
  const bar = part('div', 'crew-row')
  const other = b.crew.spells.filter((s) => !m.spells.includes(s.id))
  if (other.length) {
    const learn = part('select')
    learn.id = 'crew-learn'
    learn.setAttribute('aria-label', tr('crew.learn'))
    learn.add(new Option(tr('crew.learn'), ''))
    for (const s of other) learn.add(new Option(caption(s, locale), String(s.id)))
    learn.onchange = () => {
      const id = Number(learn.value)
      if (id && b.learn(b.seat, id, true)) draw(false, 'crew-edit-' + id)
    }
    bar.append(learn)
  }
  bar.append(
    icon(
      'create',
      tr('crew.newSpell'),
      tr('crew.newSpell'),
      () => {
        b.addSpell()
        draw(true, 'crew-name')
      },
      b.crew.spells.length >= maxSpells,
    ),
  )
  host.append(learned, bar, part('small', '', tr('crew.keep')))
}
