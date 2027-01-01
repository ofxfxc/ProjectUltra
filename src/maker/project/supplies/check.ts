/** @file 跨模块验证物品编号，保证编辑器、导入和导出共用同一套约束。 */
import type { Draft } from '../draft.ts'
import { products } from '../logic/stock.ts'
import { districts, scenery } from '../atlas.ts'
import { valid } from '../schema.ts'
import { seats } from '../crew/model.ts'
import type { Settlement } from '../settlement.ts'
import { requireGift } from './refs.ts'
export function checkSupplies(d: Draft) {
  const book = d.supplies
  for (const shop of book?.shops ?? []) {
    const scene = shop.front?.art
    if (!scene) continue
    const key = 'supplies.' + shop.id + '.front.art.'
    const asset = d.art?.sources.find((s) => s.id === scene.source)?.asset
    valid(!!asset, key + 'source')
    valid(Object.hasOwn(asset.clips, scene.clip), key + 'clip')
    if (scene.talk) valid(Object.hasOwn(asset.clips, scene.talk), key + 'talk')
  }
  for (const garment of book?.gear ?? [])
    for (const wearer of garment.wearers ?? [])
      valid(
        seats.indexOf(wearer) < (d.crew?.count ?? 2),
        'supplies.' + garment.id + '.wearers → ' + wearer,
      )
  for (const [room, page] of districts(d))
    for (const rule of page.logic ?? []) {
      for (const row of [...rule.tests, ...rule.actions])
        for (const product of products(row)) requireGift(book, product, room + '.' + rule.id)
    }
  for (const p of scenery(d)) {
    requireGift(book, p.gift, p.id + '.gift')
    if (p.shop)
      valid(
        book?.shops.some((shop) => shop.id === p.shop),
        p.id + '.shop → ' + p.shop,
      )
  }
  function check(table: Settlement, key: string) {
    for (const [when, p] of Object.entries(table))
      if (p.reward) requireGift(book, p.reward.gift, key + '.' + when)
  }
  for (const group of d.lineups ?? []) {
    if (group.settlement) check(group.settlement, group.id + '.settlement')
    for (const [id, table] of Object.entries(group.payouts ?? {}))
      check(table, group.id + '.payouts.' + id)
  }
}
