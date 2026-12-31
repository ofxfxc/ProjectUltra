/** @file 队伍随身物与寄存栏。先计算整批物品去向，再通过交易执行。 */
import type { Item } from './combat.ts'

/** @brief 对全队生效。按件计数，装备和重要物品单独管理。省略 inventory 时沿用无容量上限的旧背包。 */
export interface InventoryOptions {
  /** @brief 随身容量。省略时不限制总件数。 */
  pocket?: number
  /** @brief 寄存容量。默认为零，此时不能寄存。 */
  storage?: number
  /** @brief 满载时默认尝试把多出来的部分寄存。refuse 仍可手动存取。 */
  overflow?: 'store' | 'refuse'
}
/** @brief 一批物品的分配。两处的增量之和等于领取数量。 */
export interface ItemPlacement {
  readonly item: number
  readonly pocket: number
  readonly storage: number
}
/** @brief 一处物品栏的实测占用，容量省略时没有全队上限。 */
export interface Space {
  readonly used: number
  readonly capacity?: number
  readonly available: number
}
/** @brief 查看与操作队伍库存。查询无副作用，寄存和取出受 campaign:before 控制。 */
export interface ItemStock {
  readonly pocket: Space
  readonly storage: Space
  /** @brief 安全读取指定物品的寄存数量。 */
  stored(item: number): number
  /** @brief 某物品的总数或随身、寄存数量。 */
  count(item: number, place?: 'pocket' | 'storage' | 'total'): number
  /** @brief 预览整批入账。数量无效或两边都放不下时返回 undefined。 */
  plan(item: number, amount?: number): ItemPlacement | undefined
  /** @brief 手动寄存，不会因为自动溢出设置为 refuse 而被拒绝。 */
  deposit(item: number, amount?: number): boolean
  /** @brief 从寄存栏取回物品。不够或放不下时保留原状。 */
  withdraw(item: number, amount?: number): boolean
}
type Move = 'deposit' | 'withdraw'
type Transfer = (kind: Move, item: number, count: number, commit: () => boolean) => boolean
const valid = (v: number) => Number.isSafeInteger(v) && v >= 0
const max = Number.MAX_SAFE_INTEGER
const view = (used: number, capacity?: number): Space =>
  Object.freeze({ used, capacity, available: Math.max(0, (capacity ?? max) - used) })
const storable = (item: Item) => item.kind !== 'key' && !item.pocketOnly

/** @internal 寄存清单与物品目录保持索引一致。修改入口只交给 Campaign。 */
export class StockLedger {
  private readonly bag: readonly Item[]
  private readonly reserve: number[]
  private readonly rules: Readonly<InventoryOptions>
  readonly access: ItemStock
  constructor(bag: readonly Item[], policy: InventoryOptions | undefined, transfer: Transfer) {
    this.bag = bag
    this.reserve = bag.map(() => 0)
    if (policy !== undefined && (!policy || typeof policy !== 'object' || Array.isArray(policy)))
      throw new RangeError('背包规则须为对象')
    this.rules = Object.freeze({
      pocket: policy?.pocket,
      storage: policy?.storage === undefined ? 0 : policy.storage,
      overflow: policy?.overflow === undefined ? 'store' : policy.overflow,
    })
    const { pocket, storage, overflow } = this.rules
    if (
      (pocket !== undefined && !valid(pocket)) ||
      (storage !== undefined && !valid(storage)) ||
      (overflow !== 'store' && overflow !== 'refuse')
    )
      throw new RangeError('背包容量或溢出规则无效')
    const book = this
    this.access = Object.freeze({
      get pocket() {
        return book.usage('pocket')
      },
      get storage() {
        return book.usage('storage')
      },
      stored: (item: number) => book.count(item, 'storage'),
      count: (item: number, place: 'pocket' | 'storage' | 'total' = 'total') => book.count(item, place),
      plan: (item: number, amount = 1) => book.plan(item, amount),
      deposit: (item: number, amount = 1) => book.move('deposit', item, amount, transfer),
      withdraw: (item: number, amount = 1) => book.move('withdraw', item, amount, transfer),
    })
  }
  private entry(item: number) {
    return valid(item) && item < this.bag.length ? this.bag[item] : undefined
  }
  private count(item: number, place: 'pocket' | 'storage' | 'total') {
    const row = this.entry(item)
    if (!row) return 0
    return place === 'storage'
      ? this.reserve[item]
      : place === 'pocket'
        ? row.count
        : Math.min(max, row.count + this.reserve[item])
  }
  private usage(place: 'pocket' | 'storage') {
    let n = 0
    for (let i = 0; i < this.bag.length; i++) {
      if (this.bag[i].kind === 'key') continue
      n = Math.min(max, n + (place === 'storage' ? this.reserve[i] : this.bag[i].count))
    }
    return view(n, place === 'storage' ? (this.rules.storage ?? 0) : this.rules.pocket)
  }
  private plan(item: number, amount: number): ItemPlacement | undefined {
    const row = this.entry(item)
    if (
      !row ||
      !valid(row.count) ||
      !valid(amount) ||
      !amount ||
      row.count > max - amount - this.reserve[item]
    )
      return
    const pocket =
      row.kind === 'key' || this.rules.pocket === undefined
        ? amount
        : Math.min(amount, this.usage('pocket').available)
    const storage = amount - pocket
    if (
      storage &&
      (!storable(row) || this.rules.overflow !== 'store' || storage > this.usage('storage').available)
    )
      return
    return Object.freeze({ item, pocket, storage })
  }
  /** @brief 预览后脚本仍可能更改背包。提交前重新检查每个去向。 */
  credit(plan: ItemPlacement) {
    const { item, pocket, storage } = plan
    const current = this.plan(item, pocket + storage)
    if (!current || current.pocket !== pocket || current.storage !== storage) return false
    this.bag[item].count += pocket
    this.reserve[item] += storage
    return true
  }
  private move(kind: Move, item: number, n: number, transfer: Transfer) {
    const row = this.entry(item)
    if (!row || !storable(row) || !valid(n) || !n) return false
    const add = kind === 'deposit' ? n : -n
    const fits = () =>
      row === this.entry(item) &&
      storable(row) &&
      valid(row.count) &&
      valid(row.count - add) &&
      valid(this.reserve[item] + add) &&
      (add > 0
        ? this.usage('storage').available >= n
        : this.rules.pocket === undefined || this.usage('pocket').available >= n)
    if (!fits()) return false
    return transfer(kind, item, n, () => {
      if (!fits()) return false
      row.count -= add
      this.reserve[item] += add
      return true
    })
  }
  snapshot() {
    return this.rules.storage ? { storage: this.reserve.slice() } : {}
  }
  accepts(pocket: readonly number[], storage?: readonly number[]) {
    if (
      pocket.length !== this.bag.length ||
      (storage !== undefined && (!Array.isArray(storage) || storage.length !== this.bag.length))
    )
      return false
    let p = 0,
      s = 0
    for (let i = 0; i < this.bag.length; i++) {
      const item = this.bag[i],
        hand = pocket[i],
        left = storage === undefined ? 0 : storage[i]
      if (!valid(hand) || !valid(left) || left > max - hand || (left && !storable(item))) return false
      if (item.kind !== 'key') p += hand
      s += left
    }
    return (this.rules.pocket === undefined || p <= this.rules.pocket) && s <= (this.rules.storage ?? 0)
  }
  load(storage?: readonly number[]) {
    for (let i = 0; i < this.reserve.length; i++) this.reserve[i] = storage?.[i] ?? 0
  }
}
