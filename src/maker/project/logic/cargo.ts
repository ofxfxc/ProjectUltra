/** @file 地图事件中的物品条件和物资动作。引用目录编号，队员序号从 0 开始。 */
import type { Slot } from '../../../engine/index.ts'
import type { ProductId, SupplyId, GearId } from '../supplies/model.ts'
import { productId, itemId, gearId } from '../supplies/refs.ts'
import { seats } from '../crew/model.ts'
import { integer, pick, valid, object } from '../schema.ts'
export const itemPlaces = ['pocket', 'storage', 'total', 'pending'] as const
export const gearPlaces = ['spare', 'worn', 'owned'] as const
export const moves = ['give', 'deposit', 'withdraw', 'collect', 'use'] as const
export const kitSlots = ['weapon', 'armor', 'armor2'] as const satisfies readonly Slot[]
export const cargoOrders = ['transfer', 'exchange', 'equip', 'unequip'] as const
export const recipeLimit = 16
export const stackLimit = [1, 999999] as const
/** @brief 物品总数不含待领。装备总数含已穿戴，worn 可指定一名角色。 */
export interface Quantity {
  type: 'quantity'
  product: ProductId
  place: (typeof itemPlaces)[number] | (typeof gearPlaces)[number]
  member?: number
  min: number
}
export interface Parcel {
  product: ProductId | 'gold'
  units: number
}
export type CargoOrder =
  | { type: 'transfer'; product: SupplyId; move: 'use'; member: number }
  | { type: 'transfer'; product: SupplyId; move: Exclude<(typeof moves)[number], 'use'>; units: number }
  | { type: 'exchange'; pay: Parcel[]; receive: Parcel[]; defer: boolean }
  | { type: 'equip'; product: GearId; member: number; slot?: Slot }
  | { type: 'unequip'; member: number; slot: Slot }

const member = (r: Record<string, unknown>, key: string) =>
  integer(r.member, [0, seats.length - 1], key + '.member')
export function readQuantity(r: Record<string, unknown>, path: string): Quantity {
  const product = productId(r.product, path + '.product')
  const place = product.startsWith('gear-')
    ? pick(gearPlaces, r.place, path + '.place')
    : pick(itemPlaces, r.place, path + '.place')
  const min = integer(r.min, stackLimit, path + '.min')
  return {
    type: 'quantity',
    product,
    place,
    min,
    ...(place === 'worn' && r.member !== undefined ? { member: member(r, path) } : {}),
  }
}
export function parcels(raw: unknown, path: string): Parcel[] {
  valid(Array.isArray(raw) && raw.length <= recipeLimit, path)
  return Array.from(raw, (v, i) => {
    const key = path + '.' + i
    const row = object(v, key)
    return {
      product: row.product === 'gold' ? 'gold' : productId(row.product, key + '.product'),
      units: integer(row.units, stackLimit, key + '.units'),
    }
  })
}
/** @brief 剧本和拦截器都走严格解码，忽略无关字段，拒绝空交易。 */
export function readCargo(
  type: CargoOrder['type'],
  r: Record<string, unknown>,
  path: string,
): CargoOrder {
  switch (type) {
    case 'equip':
      return {
        type,
        product: gearId(r.product, path + '.product'),
        member: member(r, path),
        ...(r.slot === undefined ? {} : { slot: pick(kitSlots, r.slot, path + '.slot') }),
      }
    case 'unequip':
      return { type, member: member(r, path), slot: pick(kitSlots, r.slot, path + '.slot') }
    case 'transfer': {
      const product = itemId(r.product, path + '.product')
      const move = pick(moves, r.move, path + '.move')
      return move === 'use'
        ? { type, product, move, member: member(r, path) }
        : { type, product, move, units: integer(r.units, stackLimit, path + '.units') }
    }
    case 'exchange': {
      const pay = parcels(r.pay, path + '.pay')
      const receive = parcels(r.receive, path + '.receive')
      valid(pay.length + receive.length > 0, path + '.exchange')
      valid(typeof r.defer === 'boolean', path + '.defer')
      return { type, pay, receive, defer: r.defer }
    }
  }
}
