/** @file 只识别合法引用。解析整稿以后才检查目标是否存在，允许先写使用处后写词条。 */
import { valid } from '../schema.ts'
import type { Gift, ProductId, GearId, SupplyId, ShopId, Supplies } from './model.ts'
const ref = (value: unknown, key: string) =>
  typeof value === 'string' && new RegExp('^' + key + '-[1-9][0-9]{0,8}$').test(value)
export function itemId(v: unknown, k: string): SupplyId {
  valid(v === 'tea' || ref(v, 'item'), k)
  return v as SupplyId
}
export function gearId(v: unknown, k: string): GearId {
  valid(ref(v, 'gear'), k)
  return v as GearId
}
export function shopId(v: unknown, k: string): ShopId {
  valid(ref(v, 'shop'), k)
  return v as ShopId
}
export function productId(v: unknown, k: string): ProductId {
  return ref(v, 'gear') ? gearId(v, k) : itemId(v, k)
}
export function readGift(v: unknown, k: string): Gift {
  return v === 'gold' || v === 'heal' ? v : productId(v, k)
}
export function productGift(v: Gift): v is ProductId {
  return v !== 'gold' && v !== 'heal'
}
export function findProduct(s: Supplies | undefined, id: ProductId) {
  return s?.items.find((p) => p.id === id) ?? s?.gear.find((p) => p.id === id)
}
export function requireGift(s: Supplies | undefined, id: Gift, at: string) {
  if (productGift(id)) valid(!s ? id === 'tea' : !!findProduct(s, id), at + ' → ' + id)
}
