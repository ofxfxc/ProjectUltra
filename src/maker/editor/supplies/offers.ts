/** @file 逐条编辑店主话题、加工配方、解锁关系与对外消息。用 ID 跟踪光标。 */
import {
  frontLimits,
  type Shopfront,
  type Supplies,
  type OfferText,
} from '../../project/supplies/model.ts'
import { nameLimit } from '../../project/logic/topics.ts'
import { options } from '../dom.ts'
import { part, keycap } from '../inputs.ts'
import { controls, grid, type Form } from './fields.ts'
import {
  addOffer,
  roomFor,
  dependents,
  removeOffer,
  parents,
  type OfferList,
  type DeskCursor,
} from './desk.ts'
import { materials } from './materials.ts'

/** @brief 复制、排序、删除不会重排前置话题的引用。 */
export function offerForm(
  ui: Form,
  f: Shopfront,
  host: HTMLElement,
  cursor: DeskCursor,
  kind: OfferList,
) {
  const { tr, book, locale, draw } = ui
  const { word, passage, choice, toggle, note } = controls(ui)
  const rows = f[kind],
    talking = kind === 'tales'
  const n = Math.max(
    0,
    rows.findIndex((r) => r.id === cursor[kind]),
  )
  const row = rows[n] as OfferText | undefined
  const name = (x: OfferText) => x.name[locale].trim() || x.id
  const pick = part('select'),
    group = part('div', 'goods-picker')
  pick.id = 'goods-rule'
  pick.setAttribute('aria-label', tr(talking ? 'goods.tales' : 'goods.formulas'))
  pick.disabled = !row
  options(
    pick,
    rows.map((r) => r.id),
    (_, i) => i + 1 + ' · ' + name(rows[i]),
  )
  if (row) pick.value = cursor[kind] = row.id
  pick.onchange = () => {
    book.split()
    cursor[kind] = pick.value
    draw()
  }
  const front = (s: Supplies, i: number) => s.shops[i].front!
  const current = (s: Supplies, i: number) => front(s, i)[kind][n]
  const create = (copy: boolean) => {
    book.edit(
      (s, i) =>
        (cursor[kind] = addOffer(
          front(s, i),
          kind,
          s.items[0]?.id ?? s.gear[0]?.id,
          copy ? n : undefined,
        )),
    )
    draw()
    const node = document.getElementById('goods-caption') as HTMLInputElement | null
    node?.focus()
    node?.select()
  }
  const full = !roomFor(f, kind)
  const add = keycap(
    tr('goods.add'),
    tr(talking ? 'goods.newTopic' : 'goods.newRecipe'),
    () => create(false),
    full,
  )
  add.id = 'goods-new'
  group.append(pick, add)
  host.append(group)
  if (!row) {
    host.append(note(talking ? 'goods.topicHint' : 'goods.recipeHint'))
    return
  }
  const refs = dependents(f, row),
    actions = part('div', 'goods-actions goods-line-actions')
  const shift = (delta: number) => {
    book.edit((s, i) => {
      const items = front(s, i)[kind]
      const m = n + delta
      ;[items[m], items[n]] = [items[n], items[m]]
    })
    draw()
  }
  const copy = keycap(tr('goods.copy'), tr('goods.copy'), () => create(true), full)
  copy.id = 'goods-clone'
  const del = keycap(
    tr('goods.remove'),
    tr(refs.length ? 'goods.block' : 'goods.remove'),
    () => {
      if (book.edit((s, i) => removeOffer(front(s, i), kind, n)))
        cursor[kind] = rows[n + 1]?.id ?? rows[n - 1]?.id
      draw()
    },
    !!refs.length,
  )
  del.id = 'goods-drop'
  actions.append(
    part('code', '', row.id),
    keycap('↑', tr('goods.earlier'), () => shift(-1), n === 0),
    keycap('↓', tr('goods.later'), () => shift(1), n === rows.length - 1),
    copy,
    del,
  )
  host.append(actions)
  if (refs.length)
    host.append(part('small', 'goods-note', tr('goods.used') + '   ' + refs.map(name).join(' · ')))
  host.append(
    word('caption', 'goods.offer', row.name[locale], frontLimits.name, (s, i, v) => {
      const r = current(s, i)
      r.name[locale] = v
      pick.options[n].text = n + 1 + ' · ' + name(r)
    }),
  )
  const eligible = new Map(parents(f, row).map((t) => [t.id, name(t)]))
  host.append(
    grid(
      choice(
        'after',
        'goods.after',
        row.after ?? '',
        ['', ...eligible.keys()],
        (s, i, v) => {
          if (v) current(s, i).after = v
          else delete current(s, i).after
        },
        (k) => eligible.get(k) ?? tr('goods.immediate'),
      ),
      word('signal', 'goods.signal', row.signal ?? '', nameLimit, (s, i, v) => {
        if (v) current(s, i).signal = v.normalize('NFC')
        else delete current(s, i).signal
      }),
    ),
    note('goods.signalHint'),
  )
  if (talking) {
    const t = f.tales[n]
    host.append(
      passage(
        'talk',
        'goods.line',
        t.text[locale],
        frontLimits.body,
        (s, i, v) => (front(s, i).tales[n].text[locale] = v),
      ),
      toggle('once', tr('goods.once'), !!t.once, (s, i, v) => (front(s, i).tales[n].once = v), false),
    )
  } else materials(ui, host, f.formulas[n], n)
}
