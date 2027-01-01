/** @file 动态报价与试穿差值。展示、询价和确认三次读取，确认令牌也包含发货去向。 */
import { synchronous } from '../../engine/events/diagnostics.ts'
import { fieldHealing, type Game, type ResourceLine, type Text } from '../../engine/index.ts'
import { fieldHint } from '../item-hint.ts'
import type { StoreRecipe, StoreRow } from './model.ts'

function compare(g: Game, id: number) {
  const tr = g.i18n,
    gear = g.project.gear![id]
  const lines = gear.hint ? [tr.resolve(gear.hint)] : []
  const show = (n: number) => (n > 0 ? '+' + n : n.toString())
  g.party.forEach((h, i) => {
    const seen = new Set<string>()
    for (const slot of g.slots) {
      const stats = g.outfit(i, slot, id)
      if (!stats) continue
      const a = stats.attack - h.attack,
        d = stats.defense - (h.defense ?? 0)
      const stat = 'AT ' + show(a) + '   DF ' + show(d)
      if (seen.has(stat)) continue
      const side = g.slots.length > 2 && slot !== 'weapon' ? ' ' + (slot === 'armor2' ? 'Ⅱ' : 'Ⅰ') : ''
      lines.push(tr.resolve(h.name) + side + '   ' + stat)
      seen.add(stat)
    }
    if (!seen.size) lines.push(tr.resolve(h.name) + '   ' + tr.t('bag.blocked'))
  })
  return lines
}

/** @internal 卖装备只读备品数量，寄存出售单独读取仓库。 */
export function offers(g: Game, page: string): StoreRow[] {
  const tr = g.i18n,
    buy = page === 'buy',
    kind = buy ? 'buy' : 'sell',
    box = page === 'storage'
  const rows: StoreRow[] = []
  g.shop!.stock.forEach((p, stock) => {
    const place = box ? 'storage' : 'pocket'
    const count = 'item' in p ? g.stock.count(p.item, buy ? 'total' : place) : g.gear[p.gear]
    if (
      !buy &&
      (!count || ('item' in p ? !box && page !== 'pocket' : g.project.gear![p.gear].slot !== page))
    )
      return
    const price = g.quote(kind, stock)
    if (price === undefined) return
    const thing = 'item' in p ? g.bag[p.item] : g.project.gear![p.gear]
    const delivery = buy && 'item' in p ? g.stock.plan(p.item) : undefined
    const left = buy ? g.stockLeft(stock) : Infinity
    const blocked =
      left === 0
        ? '@store.soldOut'
        : buy && 'item' in p && !delivery
          ? '@storage.noSpace'
          : buy && price > g.gold
            ? '@store.funds'
            : undefined
    const info = [
      tr.t('store.held', { n: count }) +
        (left !== undefined && isFinite(left) ? '   ·   ' + tr.t('store.left', { n: left }) : ''),
    ]
    if (delivery?.storage) info.push(tr.t('storage.send'))
    if ('item' in p) {
      const item = g.bag[p.item]
      const hint = fieldHint(tr, item)
      if (hint) info.push(tr.resolve(hint))
      else if (fieldHealing(item)) info.push(tr.t('hint.heal', { amount: fieldHealing(item) }))
    } else info.push(...compare(g, p.gear))
    const question =
      tr.t('store.' + (box ? 'direct' : kind), { item: thing.name, n: price }) +
      (delivery?.storage ? '\n' + tr.t('storage.send') : '')
    rows.push({
      key: kind + '/' + stock,
      label: thing.name,
      stock,
      meta: left === 0 ? '@store.soldOut' : price + ' G',
      detail: info.join('\n'),
      blocked,
      confirm: { question, token: JSON.stringify([p, thing.id, thing.name, price, delivery, place]) },
      select({ notice }) {
        const ok = buy ? g.buy(stock, price) : g.sell(stock, place, price)
        if (ok)
          notice({
            key: buy ? (delivery?.storage ? 'storage.sent' : 'bag.bought') : 'bag.sold',
            values: { item: thing.name },
          })
        return ok
      },
    })
  })
  return rows
}
function material(g: Game, r: ResourceLine) {
  if ('gold' in r) return r.gold + ' G'
  const item =
    'item' in r
      ? g.bag[typeof r.item === 'number' ? r.item : g.itemIndex(r.item)]
      : g.project.gear?.[typeof r.gear === 'number' ? r.gear : g.gearIndex(r.gear)]
  return (item ? g.i18n.resolve(item.name) : '?') + ' ×' + (r.count ?? 1)
}
/** @internal 以实际收支顺序列出所有材料。确认时清单或产物去向发生变化则作废。 */
export function recipe(g: Game, r: StoreRecipe): StoreRow {
  const tr = g.i18n
  const terms = typeof r.trade === 'function' ? r.trade(g) : r.trade
  const receipt = g.previewExchange(terms)
  const list = ['pay', 'receive'] as const
  const lines = list.flatMap((k) =>
    terms[k]?.length
      ? [
          tr.t(k === 'pay' ? 'store.need' : 'store.get') +
            '   ' +
            terms[k]!.map((line) => material(g, line)).join(' + '),
        ]
      : [],
  )
  for (const p of receipt?.placements ?? []) {
    if (p.storage)
      lines.push(tr.t('storage.box') + '   ' + material(g, { item: p.item, count: p.storage }))
    if (p.pending)
      lines.push(tr.t('storage.claims') + '   ' + material(g, { item: p.item, count: p.pending }))
  }
  const summary = lines.join('\n')
  return {
    key: 'craft/' + r.id,
    label: r.label,
    detail: (r.hint ? tr.resolve(r.hint) + '\n' : '') + summary,
    blocked: receipt ? undefined : '@store.missing',
    confirm: { question: summary + '\n' + tr.t('store.exchange'), token: JSON.stringify(receipt) ?? '' },
    select({ notice }) {
      const ok = !!receipt && g.exchange(receipt)
      if (ok) {
        notice('@store.crafted')
        synchronous(r.done?.(g))
      }
      return ok
    },
  }
}
/** @internal 服务费变动后须重新确认。 */
export function rest(g: Game): StoreRow | undefined {
  const n = g.quote('heal')
  if (n === undefined) return
  const question: Text = { key: 'store.rest', values: { n } }
  return {
    key: 'rest',
    label: '@bag.rest',
    meta: n + ' G',
    detail: question,
    blocked: g.party.every((h) => h.hp === h.maxHp)
      ? '@store.well'
      : n > g.gold
        ? '@store.funds'
        : undefined,
    confirm: { question, token: String(n) },
    select({ notice }) {
      const ok = g.heal(n)
      if (ok) notice('@bag.well')
      return ok
    },
  }
}
