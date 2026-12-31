/** @file 整笔交换。先在库存副本上扣完所有成本，再分配产物。失败时没有任何一件物品先被交出。 */
import type { Campaign } from './campaign.ts'
import type { StockLedger, ItemPlacement } from './stock.ts'

/** @brief 目录可以引用稳定编号，也能沿用旧工程的下标。金币单独计数。 */
export type ResourceLine<K extends number | string = number | string> =
  | { readonly item: K; readonly count?: number }
  | { readonly gear: K; readonly count?: number }
  | { readonly gold: number }

type ResolvedLine = Required<ResourceLine<number>>

/** @brief 多项对多项的有序交换。只消耗随身物、未穿戴装备和金币。 */
export interface Exchange {
  pay?: readonly ResourceLine[]
  receive?: readonly ResourceLine[]
  /** @brief 明确允许未装下的产物进入待领。默认整笔回退。 */
  defer?: boolean
}

/** @brief 交易事件所见的不可变清单，数量已补齐。placements 与 receive 中的物品按出现顺序对应。 */
export interface ExchangeReceipt {
  readonly pay: readonly ResolvedLine[]
  readonly receive: readonly ResolvedLine[]
  readonly placements: readonly ItemPlacement[]
  readonly defer: boolean
}
const valid = (n: number) => Number.isSafeInteger(n) && n >= 0
function resolve(c: Campaign, rows: readonly ResourceLine[]): readonly ResolvedLine[] | undefined {
  if (!Array.isArray(rows)) return
  const indexed: ResolvedLine[] = []
  for (const line of rows) {
    if (!line || typeof line !== 'object' || Array.isArray(line)) return
    if ('gold' in line) {
      if ('gear' in line || 'item' in line || 'count' in line || !valid(line.gold) || !line.gold) return
      indexed.push(Object.freeze({ gold: line.gold }))
      continue
    }
    if ('item' in line === 'gear' in line) return
    const count = line.count === undefined ? 1 : line.count
    if (!valid(count) || !count) return
    if ('item' in line) {
      const item = typeof line.item === 'string' ? c.itemIndex(line.item) : line.item
      if (!valid(item) || item >= c.bag.length) return
      indexed.push(Object.freeze({ item, count }))
    } else {
      const gear = typeof line.gear === 'string' ? c.gearIndex(line.gear) : line.gear
      if (!valid(gear) || gear >= c.gear.length) return
      indexed.push(Object.freeze({ gear, count }))
    }
  }
  return Object.freeze(indexed)
}

/** @internal 将外部描述与运行中的交易分开。拦截器修改原描述不影响本次交换。 */
export function exchangeTerms(c: Campaign, request: Exchange) {
  if (
    !request ||
    typeof request !== 'object' ||
    (request.defer !== undefined && typeof request.defer !== 'boolean')
  )
    return
  const pay = resolve(c, request.pay === undefined ? [] : request.pay)
  const receive = resolve(c, request.receive === undefined ? [] : request.receive)
  if (!pay || !receive || !(pay.length || receive.length)) return
  return { pay, receive, defer: request.defer === true }
}
type Terms = NonNullable<ReturnType<typeof exchangeTerms>>

/** @internal 独立计算，不发事件、不调用脚本。寄存、待领与道具领取使用同一套容量规则。 */
export function planExchange(c: Campaign, ledger: StockLedger, terms: Terms) {
  let gold = c.gold
  const gear = c.gear.slice()
  const { bag, book } = ledger.copy()
  const placements: ItemPlacement[] = []
  for (const [lines, sign] of [
    [terms.pay, -1],
    [terms.receive, 1],
  ] as const) {
    for (const row of lines) {
      if ('gold' in row) {
        gold += sign * row.gold
        if (!valid(gold)) return
      } else if ('gear' in row) {
        gear[row.gear] += sign * row.count
        if (!valid(gear[row.gear])) return
      } else if (sign === -1) {
        const item = bag[row.item]
        item.count -= row.count
        if (!valid(item.count)) return
      } else {
        const p = book.plan(row.item, row.count, terms.defer)
        if (!p || !book.credit(p)) return
        placements.push(p)
      }
    }
  }
  const pocket = bag.map((entry) => entry.count)
  const { storage, pending } = book.snapshot()
  if (!ledger.accepts(pocket, storage, pending)) return
  const receipt: ExchangeReceipt = Object.freeze({ ...terms, placements: Object.freeze(placements) })
  return { gold, gear, pocket, storage, pending, receipt }
}

/** @internal 拦截器改动过队伍时，不能擅自改寄存或把已承诺的物品挪进待领。 */
export function samePlacement(a: ExchangeReceipt, b: ExchangeReceipt) {
  return (
    a.placements.length === b.placements.length &&
    a.placements.every(({ item, pocket, storage, pending }, i) => {
      const r = b.placements[i]
      return item === r.item && pocket === r.pocket && storage === r.storage && pending === r.pending
    })
  )
}
