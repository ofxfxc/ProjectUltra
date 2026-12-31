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
  /** @brief 内置寄存入口，默认背包。point 在存档点开放，custom 由剧情主动打开。 */
  access?: 'menu' | 'point' | 'custom'
}
/** @brief 物品入账去向。仅不可重试的剧情发放会把超出容量的部分记在待领栏。 */
export interface ItemPlacement {
  readonly item: number
  readonly pocket: number
  readonly storage: number
  /** @brief 待领件数。未溢出时省略。 */
  readonly pending?: number
}
/** @brief 一处物品栏的实测占用，容量省略时没有全队上限。 */
export interface Space {
  readonly used: number
  readonly capacity?: number
  readonly available: number
}
/** @brief 查看与操作队伍库存。查询无副作用，寄存和取出受 campaign:before 控制。 */
export interface ItemStock {
  /** @brief 内置界面的寄存入口。脚本仍可另行开放。 */
  readonly access: 'menu' | 'point' | 'custom'
  readonly pocket: Space
  readonly storage: Space
  /** @brief 安全读取指定物品的寄存数量。 */
  stored(item: number): number
  /** @brief 仅计算已入账数量。total 为随身与寄存之和，不含待领。 */
  count(item: number, place?: 'pocket' | 'storage' | 'total'): number
  /** @brief 预览整批入账。数量无效或两边都放不下时返回 undefined。 */
  plan(item: number, amount?: number): ItemPlacement | undefined
  /** @brief 手动寄存，不会因为自动溢出设置为 refuse 而被拒绝。 */
  deposit(item: number, amount?: number): boolean
  /** @brief 从寄存栏取回物品。不够或放不下时保留原状。 */
  withdraw(item: number, amount?: number): boolean
  /** @brief 剧情自动发放时因容量不足留下的件数。 */
  pending(item: number): number
  /** @brief 补领指定件数到随身栏。受交易拦截器控制，失败时保留全部待领数量。 */
  collect(item: number, amount?: number): boolean
  /** @brief 在剧情中交出指定件数，不触发治疗。允许重要物品，不能直接从寄存或待领扣除。 */
  give(item: number, amount?: number): boolean
}
type Move = 'deposit' | 'withdraw' | 'collect'
type Transfer = (kind: Move | 'give', item: number, count: number, commit: () => boolean) => boolean
const valid = (v: number) => Number.isSafeInteger(v) && v >= 0
const max = Number.MAX_SAFE_INTEGER
const view = (used: number, capacity?: number): Space =>
  Object.freeze({ used, capacity, available: Math.max(0, (capacity ?? max) - used) })
const storable = (item: Item) => item.kind !== 'key' && !item.pocketOnly

/** @internal 寄存清单与物品目录保持索引一致。修改入口只交给 Campaign。 */
export class StockLedger {
  private readonly bag: readonly Item[]
  private readonly reserve: number[]
  private readonly due: number[]
  private readonly rules: Readonly<InventoryOptions>
  readonly access: ItemStock
  constructor(bag: readonly Item[], policy: InventoryOptions | undefined, transfer: Transfer) {
    this.bag = bag
    this.reserve = bag.map(() => 0)
    this.due = bag.map(() => 0)
    if (policy !== undefined && (!policy || typeof policy !== 'object' || Array.isArray(policy)))
      throw new RangeError('背包规则须为对象')
    this.rules = Object.freeze({
      pocket: policy?.pocket,
      storage: policy?.storage === undefined ? 0 : policy.storage,
      access: policy?.access === undefined ? 'menu' : policy.access,
      overflow: policy?.overflow === undefined ? 'store' : policy.overflow,
    })
    const { pocket, storage, overflow } = this.rules
    if (
      (pocket !== undefined && !valid(pocket)) ||
      !['menu', 'point', 'custom'].includes(this.rules.access ?? '') ||
      (storage !== undefined && !valid(storage)) ||
      (overflow !== 'store' && overflow !== 'refuse')
    )
      throw new RangeError('背包容量或溢出规则无效')
    const book = this
    this.access = Object.freeze({
      access: this.rules.access ?? 'menu',
      give: (item: number, amount = 1) => book.give(item, amount, transfer),
      get pocket() {
        return book.usage('pocket')
      },
      get storage() {
        return book.usage('storage')
      },
      pending: (item: number) => (book.entry(item) ? book.due[item] : 0),
      collect: (item: number, amount = 1) => book.move('collect', item, amount, transfer),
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
  /** @internal 剧情已推进，允许留下待领数量。普通交易应通过 access.plan 计算。 */
  plan(item: number, amount: number, defer = false): ItemPlacement | undefined {
    const row = this.entry(item)
    if (
      !row ||
      !valid(row.count) ||
      !valid(amount) ||
      !amount ||
      row.count > max - amount - this.reserve[item] - this.due[item]
    )
      return
    const pocket =
      row.kind === 'key' || this.rules.pocket === undefined
        ? amount
        : Math.min(amount, this.usage('pocket').available)
    const overflow = amount - pocket
    const storage =
      overflow && storable(row) && this.rules.overflow === 'store'
        ? Math.min(overflow, this.usage('storage').available)
        : 0
    const pending = overflow - storage
    if (pending && !defer) return
    return Object.freeze({ item, pocket, storage, ...(pending ? { pending } : {}) })
  }
  /** @brief 预览后脚本仍可能更改背包。提交前重新检查每个去向。 */
  credit(plan: ItemPlacement) {
    const { item, pocket, storage, pending } = plan
    const current = this.plan(item, pocket + storage + (pending ?? 0), !!pending)
    if (
      !current ||
      current.pocket !== pocket ||
      current.storage !== storage ||
      current.pending !== pending
    )
      return false
    this.due[item] += pending ?? 0
    this.bag[item].count += pocket
    this.reserve[item] += storage
    return true
  }
  /** @internal 结算单件回售。仓库直接扣件，不需要先取出。 */
  sell(item: number, place: 'pocket' | 'storage') {
    const row = this.entry(item)
    if (!row || row.kind === 'key') return false
    const count = place === 'storage' ? this.reserve[item] : row.count
    if (!valid(count) || !count) return false
    if (place === 'storage') this.reserve[item]--
    else row.count--
    return true
  }
  private give(item: number, n: number, transfer: Transfer) {
    const row = this.entry(item)
    if (!row || !valid(n) || !n || !valid(row.count) || row.count < n) return false
    return transfer('give', item, n, () => {
      if (row !== this.entry(item) || !valid(row.count) || row.count < n) return false
      row.count -= n
      return true
    })
  }
  private move(kind: Move, item: number, n: number, transfer: Transfer) {
    const row = this.entry(item)
    const collection = kind === 'collect'
    if (!row || !valid(n) || !n) return false
    const from = collection ? this.due : this.reserve
    const add = kind === 'deposit' ? n : -n
    const fits = () =>
      row === this.entry(item) &&
      (collection ? row.kind !== 'key' : storable(row)) &&
      valid(row.count) &&
      valid(row.count - add) &&
      valid(from[item] + add) &&
      (add > 0
        ? this.usage('storage').available >= n
        : this.rules.pocket === undefined || this.usage('pocket').available >= n)
    if (!fits()) return false
    return transfer(kind, item, n, () => {
      if (!fits()) return false
      row.count -= add
      from[item] += add
      return true
    })
  }
  /** @internal 只在批量结算时创建工作副本。不能透过副本向宿主提交交易。 */
  copy() {
    const bag = this.bag.map((item) => ({ ...item }))
    const book = new StockLedger(bag, this.rules, () => false)
    book.load(this.reserve, this.due)
    return { bag, book }
  }
  snapshot() {
    return {
      ...(this.rules.storage ? { storage: this.reserve.slice() } : {}),
      ...(this.due.some(Boolean) ? { pending: this.due.slice() } : {}),
    }
  }
  accepts(pocket: readonly number[], storage?: readonly number[], pending?: readonly number[]) {
    if (
      pocket.length !== this.bag.length ||
      (pending !== undefined && (!Array.isArray(pending) || pending.length !== this.bag.length)) ||
      (storage !== undefined && (!Array.isArray(storage) || storage.length !== this.bag.length))
    )
      return false
    let p = 0,
      s = 0
    for (let i = 0; i < this.bag.length; i++) {
      const item = this.bag[i],
        hand = pocket[i],
        left = storage === undefined ? 0 : storage[i]
      const due = pending === undefined ? 0 : pending[i]
      if (
        !valid(hand) ||
        !valid(left) ||
        !valid(due) ||
        left > max - hand - due ||
        (left && !storable(item)) ||
        (due && item.kind === 'key')
      )
        return false
      if (item.kind !== 'key') p += hand
      s += left
    }
    return (this.rules.pocket === undefined || p <= this.rules.pocket) && s <= (this.rules.storage ?? 0)
  }
  load(storage?: readonly number[], pending?: readonly number[]) {
    for (let i = 0; i < this.reserve.length; i++) {
      this.reserve[i] = storage?.[i] ?? 0
      this.due[i] = pending?.[i] ?? 0
    }
  }
}
