/** @file 物资规则的动态选项。按当前目录选择，行内金额和商品可连续修改且不相互覆盖。 */
import { gearSlots, type Slot } from '../../../engine/index.ts'
import { tradable, transactions, type TradeFact } from '../../project/logic/receipts.ts'
import { limits } from '../../project/logic/model.ts'
import { crewName, seatCount } from '../../project/crew/model.ts'
import {
  itemPlaces,
  gearPlaces,
  moves,
  recipeLimit,
  stackLimit,
  type CargoOrder,
  type Quantity,
  type Parcel,
} from '../../project/logic/cargo.ts'
import type { ProductId, SupplyId, GearId } from '../../project/supplies/model.ts'
import type { Session } from '../state.ts'
import { grantList, grantLabel } from '../supplies/options.ts'
import { part, keycap, type Controls } from './controls.ts'

type Change = (
  data: Partial<TradeFact> | Partial<CargoOrder> | Partial<Quantity>,
  group?: string,
  focus?: string,
) => void
function products(s: Session) {
  return grantList(s).filter((v): v is ProductId => v !== 'gold' && v !== 'heal')
}
function member(c: Controls, s: Session, value: number | undefined, update: Change, any = false) {
  const ids = Array.from({ length: seatCount(s.draft) }, (_, i) => String(i))
  if (any) ids.unshift('')
  c.select(
    'member',
    s.tr('cargo.member'),
    ids,
    value === undefined ? '' : String(value),
    (v) =>
      v === ''
        ? s.tr('cargo.all')
        : crewName(s.draft, Number(v), s.draft.locale) || '#' + (Number(v) + 1),
    (v) => update({ member: v === '' ? undefined : Number(v) }),
    'logic-ref',
  )
}

function amount(c: Controls, s: Session, q: Quantity, update: Change) {
  const { tr } = s
  c.select(
    'product',
    tr('cargo.product'),
    products(s),
    q.product,
    (id) => grantLabel(s, id),
    (product) =>
      update(
        { product, place: product.startsWith('gear-') ? 'spare' : 'pocket', member: undefined },
        undefined,
        c.prefix + '-product',
      ),
    'logic-ref',
  )
  const places = q.product.startsWith('gear-') ? gearPlaces : itemPlaces
  c.select(
    'place',
    tr('cargo.count'),
    places,
    q.place,
    (v) => tr(`cargo.${v}`),
    (place) => update({ place }, undefined, c.prefix + '-place'),
    'logic-ref',
  )
  if (q.place === 'worn') member(c, s, q.member, update, true)
  c.number('min', tr('logic.minimum'), q.min, stackLimit, (min, k) => update({ min }, k))
}

function equipment(
  c: Controls,
  s: Session,
  a: Extract<CargoOrder, { type: 'equip' | 'unequip' }>,
  update: Change,
) {
  const { tr, draft } = s
  const slots = gearSlots(draft.supplies?.armorSlots ?? 1)
  member(c, s, a.member, update)
  const choices: (Slot | '')[] = []
  if (a.type === 'equip') {
    const gear = draft.supplies?.gear ?? []
    c.select(
      'product',
      tr('cargo.product'),
      gear.map((p) => p.id),
      a.product,
      (v: GearId) => grantLabel(s, v),
      (product) => update({ product, slot: undefined }, undefined, c.prefix + '-product'),
      'logic-ref',
    )
    const armor = gear.find((g) => g.id === a.product)?.slot === 'armor'
    choices.push('', ...slots.filter((k) => (armor ? k !== 'weapon' : k === 'weapon')))
  } else choices.push(...slots)
  c.select(
    'slot',
    tr('goods.slot'),
    choices,
    a.slot ?? '',
    (v) => tr(v === '' ? 'cargo.auto' : v === 'armor2' ? 'cargo.armor2' : `goods.${v}`),
    (slot) => update({ slot: slot || undefined }),
    'logic-ref',
  )
}

function recipe(c: Controls, s: Session, a: Extract<CargoOrder, { type: 'exchange' }>, change: Change) {
  const { tr } = s
  const list: Parcel['product'][] = ['gold', ...products(s)]
  const wrap = part('div', 'cargo-recipe')
  for (const side of ['pay', 'receive'] as const) {
    const group = part('div', 'cargo-side')
    const lines = a[side].map((line) => ({ ...line }))
    const prefix = c.prefix + '-' + side
    const edit = (focus?: string, group?: string) =>
      change({ [side]: lines.map((v) => ({ ...v })) }, group, focus)
    const heading = part('div', 'cargo-head')
    const plus = keycap(
      '＋ ' + tr(`cargo.${side}`),
      tr(`cargo.${side}`),
      () => {
        lines.push({ product: 'gold', units: 1 })
        edit(prefix + '-' + (lines.length - 1) + '-product')
      },
      lines.length >= recipeLimit,
    )
    plus.id = prefix + '-add'
    heading.append(part('b', '', tr(`cargo.${side}`)), plus)
    group.append(heading)
    if (!lines.length) group.append(part('small', '', tr('cargo.empty')))
    for (const [i, line] of lines.entries()) {
      const id = side + '-' + i
      const row = part('div', 'cargo-line')
      const fields = c.child(row)
      fields.select(
        id + '-product',
        tr('cargo.product'),
        list,
        line.product,
        (v) => grantLabel(s, v),
        (product) => {
          line.product = product
          edit()
        },
      )
      fields.number(id + '-units', tr('goods.count'), line.units, stackLimit, (units, k) => {
        line.units = units
        edit(undefined, k)
      })
      const remove = keycap(
        '×',
        tr('lens.delete'),
        () => {
          lines.splice(i, 1)
          edit(plus.id)
        },
        a.pay.length + a.receive.length === 1,
      )
      remove.id = prefix + '-' + i + '-remove'
      row.append(remove)
      group.append(row)
    }
    wrap.append(group)
  }
  c.wrap.append(wrap)
  c.tick('defer', tr('cargo.defer'), a.defer, (defer) => change({ defer }))
  c.wrap.append(part('small', 'logic-event-note', tr('cargo.help')))
}

export function cargoFields(
  c: Controls,
  s: Session,
  item: Quantity | CargoOrder | TradeFact,
  change: Change,
) {
  const { tr } = s
  switch (item.type) {
    case 'trade': {
      const options: TradeFact['product'][] = ['*', 'gold', ...products(s)]
      c.select(
        'kind',
        tr('cargo.kind'),
        transactions,
        item.kind,
        (v) => tr(`trade.${v}`),
        (kind) =>
          change(
            { kind, product: tradable(kind, item.product) ? item.product : '*' },
            undefined,
            c.prefix + '-kind',
          ),
        'logic-ref',
      )
      c.select(
        'product',
        tr('cargo.product'),
        options.filter((v) => tradable(item.kind, v)),
        item.product,
        (v) => (v === '*' ? tr('cargo.match') : grantLabel(s, v)),
        (product) => change({ product }),
        'logic-ref',
      )
      c.number('within', tr('logic.within'), item.within, [0, limits.ms], (within, k) =>
        change({ within }, k),
      )
      c.wrap.append(part('small', 'logic-event-note', tr('cargo.tradeHelp')))
      return
    }
    case 'quantity':
      return amount(c, s, item, change)
    case 'equip':
    case 'unequip':
      return equipment(c, s, item, change)
    case 'exchange':
      return recipe(c, s, item, change)
    case 'transfer': {
      const ids = products(s).filter((v): v is SupplyId => !v.startsWith('gear-'))
      c.select(
        'product',
        tr('cargo.product'),
        ids,
        item.product,
        (v) => grantLabel(s, v),
        (product) => change({ product }),
        'logic-ref',
      )
      c.select(
        'move',
        tr('cargo.move'),
        moves,
        item.move,
        (v) => tr(`cargo.${v}`),
        (move) =>
          change(
            move === 'use' ? { move, member: 0 } : { move, units: item.move === 'use' ? 1 : item.units },
            undefined,
            c.prefix + '-move',
          ),
        'logic-ref',
      )
      if (item.move === 'use') member(c, s, item.member, change)
      else
        c.number('units', tr('goods.count'), item.units, stackLimit, (units, g) => change({ units }, g))
    }
  }
}
