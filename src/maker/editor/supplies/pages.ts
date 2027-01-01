/** @file 物资档案的表单。勾选只改变相应规则，不会预支在试用中购买的装备。 */
import {
  stockLimits as limits,
  goodsKinds,
  goodsSlots,
  overflowKinds,
  storageDoors,
  type Supply,
  type Garment,
} from '../../project/supplies/model.ts'
import { crewName, seatCount, seats } from '../../project/crew/model.ts'
import { part } from '../inputs.ts'
import { controls, grid, type Form } from './fields.ts'
import { shopForm } from './shop.ts'

function settings(ui: Form, host: HTMLElement) {
  const { tr, book: b } = ui
  const { numeric, choice, toggle, note } = controls(ui)
  const { inventory: v, gold, armorSlots } = b.data
  const limit = toggle('limit', tr('goods.limit'), v.pocket !== undefined, (s, _, on) => {
    if (!on) delete s.inventory.pocket
    else s.inventory.pocket = Math.min(limits.capacity[1], Math.max(b.used, 12))
  })
  host.append(
    grid(
      numeric('gold', 'goods.start', gold, limits.gold, (s, _, n) => (s.gold = n)),
      choice(
        'slots',
        'goods.slots',
        String(armorSlots),
        ['1', '2'] as const,
        (s, _, v) => (s.armorSlots = v === '2' ? 2 : 1),
        (n) => n,
      ),
    ),
  )
  const used = part('p', 'goods-load')
  used.id = 'goods-load'
  host.append(
    used,
    v.pocket === undefined
      ? limit
      : grid(
          limit,
          numeric(
            'pocket',
            'goods.capacity',
            v.pocket,
            limits.capacity,
            (s, _, n) => (s.inventory.pocket = n),
          ),
        ),
  )
  host.append(
    grid(
      numeric(
        'storage',
        'goods.stored',
        v.storage ?? 0,
        limits.capacity,
        (s, _, n) => (s.inventory.storage = n),
      ),
      choice(
        'overflow',
        'goods.overflow',
        v.overflow ?? 'store',
        overflowKinds,
        (s, _, k) => (s.inventory.overflow = k),
      ),
    ),
    choice(
      'access',
      'goods.access',
      v.access ?? 'menu',
      storageDoors,
      (s, _, k) => (s.inventory.access = k),
    ),
    note('goods.tip'),
  )
}
function supplyForm(ui: Form, host: HTMLElement, row: Supply) {
  const { tr } = ui,
    { numeric, choice, toggle, note } = controls(ui)
  host.append(
    grid(
      choice('kind', 'goods.kind', row.kind, goodsKinds, (s, i, k) => {
        const p = s.items[i]
        p.kind = k
        if (k !== 'supply') {
          p.heal = p.tp = 0
          delete p.fieldHeal
          delete p.all
          delete p.cleanse
          delete p.reviveOnly
          if (k === 'key') delete p.pocketOnly
        } else p.heal = 12
      }),
      numeric('count', 'goods.amount', row.count, limits.count, (s, i, n) => (s.items[i].count = n)),
    ),
  )
  if (row.kind === 'key') {
    host.append(note('goods.keyHint'))
    return
  }
  if (row.kind === 'material') {
    host.append(
      note('goods.materialHint'),
      toggle(
        'pocketOnly',
        tr('goods.carry'),
        !!row.pocketOnly,
        (s, i, on) => {
          if (on) s.items[i].pocketOnly = true
          else delete s.items[i].pocketOnly
        },
        false,
      ),
    )
    return
  }
  host.append(
    grid(
      numeric('heal', 'goods.health', row.heal, limits.heal, (s, i, n) => (s.items[i].heal = n)),
      numeric('tp', 'goods.charge', row.tp, limits.tp, (s, i, n) => (s.items[i].tp = n)),
    ),
  )
  const separate = toggle('separate', tr('goods.separate'), row.fieldHeal !== undefined, (s, i, on) => {
    if (on) s.items[i].fieldHeal = s.items[i].heal
    else delete s.items[i].fieldHeal
  })
  host.append(
    row.fieldHeal === undefined
      ? separate
      : grid(
          separate,
          numeric(
            'field',
            'goods.field',
            row.fieldHeal,
            limits.heal,
            (s, i, v) => (s.items[i].fieldHeal = v),
          ),
        ),
  )
  if (row.fieldHeal !== undefined) host.append(note('goods.splitHint'))
  const flags = part('div', 'goods-flags')
  for (const [k, label] of [
    ['all', 'all'],
    ['cleanse', 'cleanse'],
    ['reviveOnly', 'revive'],
    ['pocketOnly', 'carry'],
  ] as const)
    flags.append(
      toggle(
        k,
        tr(`goods.${label}`),
        !!row[k],
        (s, i, on) => {
          if (on) s.items[i][k] = true
          else delete s.items[i][k]
        },
        false,
      ),
    )
  host.append(flags)
}
function gearForm(ui: Form, host: HTMLElement, row: Garment) {
  const { tr, locale, source } = ui,
    { numeric, choice, toggle } = controls(ui)
  host.append(
    grid(
      choice('slot', 'goods.slot', row.slot, goodsSlots, (s, i, k) => (s.gear[i].slot = k)),
      numeric('count', 'goods.amount', row.count, limits.count, (s, i, n) => (s.gear[i].count = n)),
    ),
    grid(
      numeric('attack', 'crew.attack', row.attack, limits.attack, (s, i, n) => (s.gear[i].attack = n)),
      numeric(
        'defense',
        'crew.defense',
        row.defense,
        limits.defense,
        (s, i, n) => (s.gear[i].defense = n),
      ),
    ),
  )
  const mods = grid()
  for (const [k, title] of [
    ['reach', 'reach'],
    ['tp', 'gain'],
    ['time', 'time'],
  ] as const)
    mods.append(
      numeric(k, `goods.${title}`, row[k] ?? 0, limits.bonus, (s, i, n) => {
        if (!n) delete s.gear[i][k]
        else s.gear[i][k] = n
      }),
    )
  const flags = part('div', 'goods-flags')
  flags.append(
    toggle('everyone', tr('goods.everyone'), !row.wearers, (s, i, on) => {
      if (on) delete s.gear[i].wearers
      else s.gear[i].wearers = [seats[0]]
    }),
  )
  for (const [index, key] of seats.slice(0, seatCount(source)).entries()) {
    const name = crewName(source, index, locale).trim() || key
    flags.append(
      toggle('seat-' + index, name, row.wearers?.includes(key) ?? false, (s, i, on) => {
        const chosen = new Set(s.gear[i].wearers)
        if (on) chosen.add(key)
        else chosen.delete(key)
        if (chosen.size) s.gear[i].wearers = [...chosen]
        else delete s.gear[i].wearers
      }),
    )
  }
  host.append(mods, part('h3', '', tr('goods.wearers')), flags)
}
/** @brief 重建所选条目。标题和说明写入当前编辑语言。 */
export function content(ui: Form, host: HTMLElement) {
  host.replaceChildren()
  const { book: b, locale } = ui
  const { word, note } = controls(ui)
  const tab = b.sheet
  if (tab === 'settings') return settings(ui, host)
  const row = b.entry
  if (!row) {
    host.append(note('goods.empty'))
    return
  }
  host.append(
    word('name', 'goods.name', row.name[locale], 64, (s, i, v) => (s[tab][i].name[locale] = v)),
  )
  if (tab === 'shops') return shopForm(ui, b.data.shops[b.index], host)
  host.append(
    word('hint', 'goods.hint', b.data[tab][b.index].hint?.[locale] ?? '', 180, (s, i, v) => {
      const p = s[tab][i]
      p.hint ??= { 'zh-CN': '', en: '', ja: '' }
      p.hint[locale] = v
      if (!Object.values(p.hint).some(Boolean)) delete p.hint
    }),
  )
  if (tab === 'items') supplyForm(ui, host, b.data.items[b.index])
  else gearForm(ui, host, b.data.gear[b.index])
}
