/** @file 探索菜单物品与交易行。始终使用目录下标，作者可经 game.panels 按稳定 key 重排。 */
import { fieldHint } from './item-hint.ts'
import { fieldHealing } from '../engine/index.ts'
import type { Game, PanelEntry, Text, Shop } from '../engine/index.ts'
import { sfx, type Cue } from './audio.ts'
import { storageBox } from './storage/box.ts'
type Action = (ok: boolean, msg: Text, cue: Cue) => void

/** @brief 默认随身物品与寄存入口。材料和重要物品在地图可查看，不会被带到使用目标页。 */
export function supplyRows(g: Game, select: (item: number) => void, report: Action): PanelEntry[] {
  const tr = g.i18n,
    rows: PanelEntry[] = []
  let pending = 0
  for (const [i, p] of g.bag.entries()) {
    pending = Math.min(Number.MAX_SAFE_INTEGER, pending + g.stock.pending(i))
    const category =
      p.kind === 'key' ? 'storage.key' : p.kind === 'material' ? 'storage.material' : undefined
    if (category && !p.count) continue
    const heal = fieldHealing(p)
    if (!p.count && g.project.inventory) continue
    rows.push({
      key: 'item/' + i,
      label: tr.resolve(p.name),
      quantity: p.count,
      meta: category ? tr.t(category) : heal ? 'HP +' + heal : tr.t('bag.combat'),
      hint: fieldHint(tr, p),
      muted: !p.count,
      accept: (ui) => {
        if (category) {
          ui.notice(p.hint || '@' + category)
          sfx('ok')
          return
        }
        if (!p.count || !heal) {
          report(false, '', 'error')
          return
        }
        select(i)
      },
    })
  }
  const s = g.stock.storage
  if (g.stock.access === 'menu' && (s.capacity || pending)) {
    rows.push({
      key: 'storage',
      label: s.capacity ? '@storage.title' : '@storage.claims',
      meta: pending ? tr.t('storage.waiting', { n: pending }) : s.used + ' / ' + s.capacity,
      hint: '@storage.hold',
      accept: () => {
        storageBox(g, { id: 'bag' })
      },
    })
  }
  return rows
}

/** @brief 商品行的价格与库存使用和最终交易相同的查询，保留隐藏商品的原始稳定键。 */
export function marketRows(g: Game, shop: Shop, buy: boolean, report: Action): PanelEntry[] {
  const tr = g.i18n,
    kind = buy ? 'buy' : 'sell'
  return shop.stock.map((p, i) => {
    const price = g.quote(kind, i)
    const thing = 'item' in p ? g.bag[p.item] : g.project.gear![p.gear]
    const count = 'item' in p ? g.bag[p.item].count : g.gear[p.gear]
    const buyingItem = buy && 'item' in p,
      delivery = buyingItem ? g.stock.plan(p.item) : undefined
    const left = buy ? g.stockLeft(i) : undefined,
      soldOut = left === 0
    const full = buyingItem && !delivery
    return {
      key: kind + '/' + i,
      label: tr.resolve(thing.name),
      quantity: count,
      hint: soldOut
        ? '@store.soldOut'
        : full
          ? '@storage.noSpace'
          : delivery?.storage
            ? '@storage.send'
            : 'item' in p
              ? fieldHint(tr, g.bag[p.item])
              : thing.hint,
      disabled: soldOut || price === undefined,
      muted: soldOut || price === undefined || (buy ? full || g.gold < price : !count),
      meta: soldOut
        ? '@store.soldOut'
        : price === undefined
          ? '@storage.noSale'
          : price + ' G' + (Number.isFinite(left) ? ' ×' + left : ''),
      accept: (ui) => {
        if (full) {
          sfx('error')
          ui.notice('@storage.noSpace')
          return
        }
        const ok = buy ? g.buy(i, price) : g.sell(i, 'pocket', price)
        report(
          ok,
          {
            key: buy ? (delivery?.storage ? 'storage.sent' : 'bag.bought') : 'bag.sold',
            values: { item: thing.name },
          },
          'buy',
        )
      },
    }
  })
}
