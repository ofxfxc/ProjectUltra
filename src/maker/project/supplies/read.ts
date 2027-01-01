/** @file 物资出现在装备、交易、剧情、战斗和掉落中。这里先校验每条记录，再确认所有引用指向正确的目录。 */
import { readFront } from './front-read.ts'
import type { InventoryOptions } from '../../../engine/index.ts'
import { seats } from '../crew/model.ts'
import { object, integer, pick, translated, valid } from '../schema.ts'
import { productId, itemId, gearId, shopId, requireGift } from './refs.ts'
import {
  goodsKinds,
  goodsSlots,
  overflowKinds,
  storageDoors,
  stockLimits as limits,
  stockSizes as sizes,
  type Supplies,
  type Supply,
  type Garment,
  type Counter,
} from './model.ts'

function list<T extends { id: string }>(
  v: unknown,
  key: string,
  limit: number,
  read: (raw: unknown, k: string) => T,
) {
  valid(Array.isArray(v) && v.length <= limit, key)
  const seen = new Set<string>()
  return Array.from(v, (data, i) => {
    const k = key + '.' + i
    const row = read(data, k)
    valid(!seen.has(row.id), k + '.id')
    seen.add(row.id)
    return row
  })
}
function named(row: Record<string, unknown>, k: string) {
  return {
    name: translated(row.name, 64, k + '.name'),
    ...(row.hint === undefined ? {} : { hint: translated(row.hint, 180, k + '.hint') }),
    count: integer(row.count, limits.count, k + '.count'),
  }
}

function readItem(raw: unknown, k: string): Supply {
  const row = object(raw, k)
  const v: Supply = {
    ...named(row, k),
    id: itemId(row.id, k + '.id'),
    kind: pick(goodsKinds, row.kind, k + '.kind'),
    heal: integer(row.heal, limits.heal, k + '.heal'),
    tp: integer(row.tp, limits.tp, k + '.tp'),
  }
  if (row.fieldHeal !== undefined) v.fieldHeal = integer(row.fieldHeal, limits.heal, k + '.fieldHeal')
  for (const key of ['all', 'cleanse', 'reviveOnly', 'pocketOnly'] as const) {
    if (row[key] === undefined) continue
    valid(typeof row[key] === 'boolean', k + '.' + key)
    if (row[key]) v[key] = true
  }
  if (v.kind !== 'supply')
    valid(
      v.fieldHeal === undefined &&
        !v.heal &&
        !v.tp &&
        !v.cleanse &&
        !v.reviveOnly &&
        !v.all &&
        (v.kind === 'material' || !v.pocketOnly),
      k + '.kind',
    )
  else {
    const battle = v.heal || v.tp || v.cleanse
    valid(battle || v.fieldHeal, k + '.effect')
    valid(!v.reviveOnly || v.heal || (!battle && v.fieldHeal), k + '.reviveOnly')
  }
  return v
}
function readGear(raw: unknown, k: string): Garment {
  const row = object(raw, k)
  const value: Garment = {
    ...named(row, k),
    id: gearId(row.id, k + '.id'),
    slot: pick(goodsSlots, row.slot, k + '.slot'),
    attack: integer(row.attack, limits.attack, k + '.attack'),
    defense: integer(row.defense, limits.defense, k + '.defense'),
  }
  for (const key of ['reach', 'tp', 'time'] as const)
    if (row[key] !== undefined) value[key] = integer(row[key], limits.bonus, k + '.' + key)
  if (row.wearers !== undefined) {
    valid(
      Array.isArray(row.wearers) && row.wearers.length > 0 && row.wearers.length <= seats.length,
      k + '.wearers',
    )
    value.wearers = Array.from(row.wearers, (v, i) => pick(seats, v, k + '.wearers.' + i))
    valid(new Set(value.wearers).size === value.wearers.length, k + '.wearers')
  }
  return value
}
function readShop(raw: unknown, k: string): Counter {
  const row = object(raw, k)
  valid(Array.isArray(row.stock) && row.stock.length <= sizes.stock, k + '.stock')
  const goods = new Set<string>()
  const value: Counter = {
    id: shopId(row.id, k + '.id'),
    name: translated(row.name, 64, k + '.name'),
    stock: Array.from(row.stock, (s, i) => {
      const path = k + '.stock.' + i,
        entry = object(s, path)
      const product = productId(entry.product, path + '.product')
      valid(!goods.has(product), path + '.product')
      goods.add(product)
      const price = integer(entry.price, limits.price, path + '.price')
      if (entry.returns !== undefined)
        valid(entry.limit !== undefined && typeof entry.returns === 'boolean', path + '.returns')
      return {
        product,
        price,
        ...(entry.limit === undefined
          ? {}
          : { limit: integer(entry.limit, limits.count, path + '.limit') }),
        ...(entry.returns === undefined ? {} : { returns: entry.returns as boolean }),
      }
    }),
  }
  if (row.front !== undefined) value.front = readFront(row.front, k + '.front')
  if (row.heal !== undefined) value.heal = integer(row.heal, limits.price, k + '.heal')
  return value
}
function readInventory(raw: unknown): InventoryOptions {
  const key = 'supplies.inventory.',
    row = object(raw, 'supplies.inventory')
  const inv: InventoryOptions = {}
  for (const n of ['pocket', 'storage'] as const)
    if (row[n] !== undefined) inv[n] = integer(row[n], limits.capacity, key + n)
  if (row.access !== undefined) inv.access = pick(storageDoors, row.access, key + 'access')
  if (row.overflow !== undefined) inv.overflow = pick(overflowKinds, row.overflow, key + 'overflow')
  return inv
}

/** @brief 解析独立物资表。人数、物件和战斗结算交给整稿校验。 */
export function readSupplies(raw: unknown): Supplies {
  const row = object(raw, 'supplies')
  const result: Supplies = {
    gold: integer(row.gold, limits.gold, 'supplies.gold'),
    inventory: readInventory(row.inventory),
    armorSlots: integer(row.armorSlots, [1, 2], 'supplies.armorSlots') as 1 | 2,
    items: list(row.items, 'supplies.items', sizes.items, readItem),
    gear: list(row.gear, 'supplies.gear', sizes.gear, readGear),
    shops: list(row.shops, 'supplies.shops', sizes.shops, readShop),
  }
  if (row.nextId !== undefined) result.nextId = integer(row.nextId, [1, 1000000000], 'supplies.nextId')
  const used = result.items.reduce((n, p) => n + (p.kind === 'key' ? 0 : p.count), 0)
  valid(
    result.inventory.pocket === undefined || result.inventory.pocket >= used,
    'supplies.inventory.pocket',
  )
  for (const shop of result.shops) {
    for (const sale of shop.stock) requireGift(result, sale.product, 'supplies.' + shop.id + '.stock')
    for (const rule of shop.front?.formulas ?? [])
      for (const parcel of [...rule.pay, ...rule.receive])
        requireGift(result, parcel.product, 'supplies.' + shop.id + '.front.' + rule.id)
  }
  return result
}
