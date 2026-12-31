/** @file 不依赖界面的资源结算与可撤销报价。 */
import type { ExchangeReceipt } from './exchange.ts'
import type { ItemPlacement } from './stock.ts'
import type { Campaign, Product, Reward, Shop, Slot } from './campaign.ts'
import type { GameScope } from './events/game-events.ts'
import { Lifetime } from './events/lifetime.ts'
import { Pipeline } from './events/pipeline.ts'

/** @brief 按商品目录项或治疗服务报价。原价不随插件变化。 */
export type Quote = {
  campaign: Campaign
  shop: Shop
  original: number
} & ({ kind: 'buy' | 'sell'; stock: number; product: Readonly<Product> } | { kind: 'heal' })

/** @brief 交易快照。装备与物品的编号相对于项目目录，商店行号相对于当前商店。 */
export type Transaction = Readonly<
  | {
      kind: 'buy' | 'sell'
      stock: number
      price: number
      product: Readonly<Product>
      placement?: ItemPlacement
      from?: 'storage'
    }
  | { kind: 'restock'; id: string; count: number }
  | { kind: 'exchange'; receipt: ExchangeReceipt }
  | { kind: 'heal'; price: number }
  | { kind: 'use'; item: number; hero: number }
  | { kind: 'equip' | 'unequip'; hero: number; gear: number; slot: Slot; previous?: number }
  | { kind: 'reward'; reward: Readonly<Reward>; placement?: ItemPlacement }
  | { kind: 'deposit' | 'withdraw' | 'collect' | 'give'; item: number; count: number }
>

/** @brief before 可否决整个请求，after 只在真正扣款或修改资源后派发一次。target 为 kind。 */
export interface CampaignEvents {
  /** @brief 准备结算交易、奖励、道具或装备。可拒绝整笔操作。 */
  'campaign:before': { campaign: Campaign; action: Transaction }
  /** @brief 交易已提交并解锁。此时可以安全发起下一笔。 */
  'campaign:after': { campaign: Campaign; action: Transaction }
}

/** @internal 同一时刻只提交一笔。后续效果在解锁后的 after 中处理。 */
export class Transactions {
  readonly prices: Pipeline<number, Quote>
  private readonly owner?: GameScope
  private writing = false
  constructor(scope?: GameScope) {
    this.owner = scope
    this.prices = new Pipeline<number, Quote>(
      scope ?? new Lifetime('campaign'),
      'campaign.price',
      (value) => {
        if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('价格须为非负安全整数')
      },
    )
  }
  apply(campaign: Campaign, action: Transaction, commit: () => boolean): boolean {
    if (this.owner?.disposed || this.writing) return false
    const events = this.owner?.events
    this.writing = true
    let cause: number | undefined
    try {
      Object.freeze(action)
      const request = events?.emit('campaign:before', { campaign, action }, action.kind)
      if (request?.cancelled || this.owner?.disposed) return false
      cause = request?.id
      if (!(events ? events.causedBy(cause, commit) : commit())) return false
    } finally {
      this.writing = false
    }
    events?.causedBy(cause, () => events.emit('campaign:after', { campaign, action }, action.kind))
    return true
  }
}
