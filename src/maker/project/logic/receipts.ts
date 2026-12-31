/** @file 已提交的资源操作进入当前房间的消息窗。目录行号只在此处解析为稳定编号。 */
import type { Game, GameScope, Transaction, Encounter, ResourceLine } from '../../../engine/index.ts'
import type { ProductId } from '../supplies/model.ts'
import { productId } from '../supplies/refs.ts'
import { pick, integer, valid } from '../schema.ts'

export const transactions = [
  'buy',
  'sell',
  'heal',
  'use',
  'battleUse',
  'give',
  'deposit',
  'withdraw',
  'collect',
  'equip',
  'unequip',
  'reward',
  'pay',
  'receive',
] as const
export type TradeKind = (typeof transactions)[number]
export type TradeTopic = `trade.${TradeKind}`
export interface TradeFact {
  type: 'trade'
  kind: TradeKind
  product: ProductId | 'gold' | '*'
  within: number
}
export function tradeTopic(v: unknown): v is TradeTopic {
  return (
    typeof v === 'string' && v.startsWith('trade.') && transactions.includes(v.slice(6) as TradeKind)
  )
}
export function tradeRoute(t: TradeFact): { topic: TradeTopic; actor: string; within: number } {
  return { topic: `trade.${t.kind}`, actor: t.product, within: t.within }
}
export function readTrade(r: Record<string, unknown>, path: string, max: number): TradeFact {
  const kind = pick(transactions, r.kind, path + '.kind')
  const product =
    r.product === '*' || r.product === 'gold' ? r.product : productId(r.product, path + '.product')
  valid(tradable(kind, product), path + '.product')
  return { type: 'trade', kind, product, within: integer(r.within, [0, max], path + '.within') }
}

/** @brief 每笔交易可同时涉及多个商品。只为该笔中不同的实物编号各发一次，忽略失败的尝试。 */
function sold(game: Game, action: Transaction, see: (kind: TradeKind, id: string) => void) {
  const item = (i: number) =>
    game.bag[i]?.id ?? (i === 0 && game.bag[i]?.name === '@tea' ? 'tea' : undefined)
  const gear = (i: number) => game.project.gear?.[i]?.id
  const publish = (kind: TradeKind, id?: string) => {
    if (id) see(kind, id)
  }
  const line = (entry: ResourceLine<number>) =>
    'item' in entry ? item(entry.item) : 'gear' in entry ? gear(entry.gear) : 'gold'
  switch (action.kind) {
    case 'exchange':
      for (const kind of ['pay', 'receive'] as const)
        for (const id of new Set(action.receipt[kind].map(line))) publish(kind, id)
      return
    case 'buy':
    case 'sell': {
      const p = action.product
      return publish(action.kind, 'item' in p ? item(p.item) : gear(p.gear))
    }
    case 'restock':
      return
    case 'heal':
      return see('heal', 'gold')
    case 'reward': {
      const r = action.reward
      if (r.gold) see('reward', 'gold')
      if (r.item !== undefined) publish('reward', item(r.item))
      if (r.gear !== undefined) publish('reward', gear(r.gear))
      return
    }
    case 'equip':
    case 'unequip':
      return publish(action.kind, gear(action.gear))
    default:
      return publish(action.kind, item(action.item))
  }
}
/** @brief 战斗消耗随实际结算提交。取消计划、无效行动、战败重试、演练和背包回滚都不留下回执。 */
export function receipts(
  scope: GameScope,
  g: Game,
  see: (id: TradeTopic, source: string) => void,
  watchBattle: boolean,
) {
  scope.on('campaign:after', ({ data }) => {
    if (data.campaign === g)
      sold(g, data.action, (kind, id) => {
        if (!scope.disposed) see(`trade.${kind}`, id)
      })
  })
  if (!watchBattle) return
  const spent = new WeakMap<Encounter, Set<number>>()
  scope.on('action:result', ({ data: { battle, result } }) => {
    const cmd = result.plan.command
    if (!battle.story || battle !== g.battle || result.blocked || cmd.kind !== 'item') return
    const rows = spent.get(battle) ?? new Set<number>()
    rows.add(cmd.index)
    spent.set(battle, rows)
  })
  scope.on('battle:closed', ({ data: { game, battle, result } }) => {
    if (game !== g || !battle.story || result === 'lost' || battle.departure?.keepItems === false) return
    for (const i of spent.get(battle) ?? []) {
      const id = g.bag[i]?.id ?? (i === 0 && g.bag[i]?.name === '@tea' ? 'tea' : undefined)
      if (id && !scope.disposed) see('trade.battleUse', id)
    }
    spent.delete(battle)
  })
}

/** @brief 金币交易筛选成交款项，买卖筛选商品，穿戴与物品操作只列兼容的目录。 */
export function tradable(kind: TradeKind, id: TradeFact['product']) {
  if (id === '*') return true
  if (kind === 'heal') return id === 'gold'
  if (['reward', 'pay', 'receive'].includes(kind)) return true
  if (id === 'gold') return false
  if (kind === 'buy' || kind === 'sell') return true
  return (kind === 'equip' || kind === 'unequip') === id.startsWith('gear-')
}
