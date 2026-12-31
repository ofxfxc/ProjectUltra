/** @file 商店可共用一份限量配额。存档记录已售数，不绑定商品位置或商店名称。 */
import type { Product, Shop } from './campaign.ts'

/** @brief 同一 id 的柜台共享销量和上限。出售给店主默认不会增加可购量。 */
export interface Quota {
  readonly id: string
  readonly max: number
  /** @brief 回售补货，最多补到初始数量。 */
  readonly returns?: boolean
}

/** @brief 存档中的销量记录。旧档缺省时全部可售。 */
export interface Sold {
  id: string
  count: number
}
const valid = (n: number) => Number.isSafeInteger(n) && n >= 0
const matches = (a: Quota | undefined, b: Quota | undefined) =>
  a?.id === b?.id && a?.max === b?.max && !!a?.returns === !!b?.returns

/** @internal 预检与提交之间若有脚本替换同一行的商品、限额或底价，整单失效。 */
export function sameProduct(a: Product, b: Product) {
  return (
    a.price === b.price &&
    matches(a.quota, b.quota) &&
    ('item' in a
      ? 'item' in b && a.item === b.item && !('gear' in b)
      : 'gear' in b && a.gear === b.gear && !('item' in b))
  )
}

/** @internal 只由 Campaign 在交易锁内写入。 */
export class Allotments {
  private known = new Map<string, Quota>()
  private sold = new Map<string, number>()
  constructor(shops: Readonly<Record<string, Shop>>) {
    for (const shop of Object.values(shops))
      for (const { quota: q } of shop.stock) {
        if (q === undefined) continue
        if (
          !q ||
          typeof q.id !== 'string' ||
          !q.id.trim() ||
          !valid(q.max) ||
          (q.returns !== undefined && typeof q.returns !== 'boolean') ||
          (this.known.has(q.id) && !matches(this.known.get(q.id), q))
        )
          throw new RangeError('商店配额无效或不一致 ' + shop.name)
        this.known.set(q.id, Object.freeze({ ...q }))
      }
  }
  accepts(list?: Sold[]) {
    if (list === undefined) return true
    if (!Array.isArray(list)) return false
    const seen = new Set<string>()
    for (const row of list) {
      if (!row || !this.known.has(row.id) || seen.has(row.id) || !valid(row.count)) return false
      seen.add(row.id)
    }
    return true
  }
  load(list: Sold[] = []) {
    this.sold = new Map(list.map(({ id, count }) => [id, count]))
  }
  snapshot() {
    const sold = Array.from(this.sold, ([id, count]) => ({ id, count })).filter((row) => row.count > 0)
    return sold.length ? { sold } : {}
  }
  used(id: string) {
    return this.known.has(id) ? (this.sold.get(id) ?? 0) : undefined
  }
  left(q?: Quota) {
    if (!q) return Infinity
    return matches(this.known.get(q.id), q) ? Math.max(0, q.max - (this.sold.get(q.id) ?? 0)) : 0
  }
  settle(q: Quota | undefined, n: 1 | -1) {
    if (q && (n > 0 || q.returns)) this.sold.set(q.id, Math.max(0, (this.sold.get(q.id) ?? 0) + n))
  }
  restore(id: string, n: number) {
    const before = this.used(id)
    if (before === undefined || before < n) return false
    this.sold.set(id, before - n)
    return true
  }
}
