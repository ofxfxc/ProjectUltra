/** @file 房间规则与玩家背包使用相同的存取、装备和整笔交换方法。 */
import type { Game, ResourceLine } from '../../../engine/index.ts'
import type { Order, Fact } from './model.ts'
import type { Quantity, CargoOrder, Parcel } from './cargo.ts'
import type { ProductId } from '../supplies/model.ts'
/** @brief 兼容旧版单品背包。显式目录不能按当前第一项猜测热茶编号。 */
export function findItem(g: Game, id: ProductId) {
  return id === 'tea' && g.bag[0]?.name === '@tea' && g.bag[0].id === undefined ? 0 : g.itemIndex(id)
}
/** @brief 查询道具和装备。穿戴件数逐槽统计，可同时穿两件相同的防具。 */
export function available(g: Game, q: Quantity) {
  switch (q.place) {
    case 'owned':
    case 'worn':
    case 'spare': {
      const index = g.gearIndex(q.product)
      if (index < 0) return 0
      if (q.place === 'spare') return g.gear[index]
      let n = q.place === 'owned' ? g.gear[index] : 0
      for (const [i, outfit] of g.equipped.entries()) {
        if (q.member !== undefined && i !== q.member) continue
        for (const slot of g.slots) if (outfit[slot] === index) n++
      }
      return n
    }
    default: {
      const index = findItem(g, q.product)
      if (index < 0) return 0
      return q.place === 'pending' ? g.stock.pending(index) : g.stock.count(index, q.place)
    }
  }
}
export function resource(g: Game, p: Parcel): ResourceLine {
  if (p.product === 'gold') return { gold: p.units }
  return p.product.startsWith('gear-')
    ? { gear: p.product, count: p.units }
    : { item: findItem(g, p.product), count: p.units }
}
/** @brief 不从商店报价、地图贴图或当前语言反查名称。 */
export function supplyAction(g: Game, a: CargoOrder) {
  switch (a.type) {
    case 'transfer': {
      const i = findItem(g, a.product)
      return i >= 0 && (a.move === 'use' ? g.use(i, a.member) : g.stock[a.move](i, a.units))
    }
    case 'equip':
      return g.equip(a.member, g.gearIndex(a.product), a.slot)
    case 'unequip':
      return g.unequip(a.member, a.slot)
    case 'exchange':
      return g.exchange({
        pay: a.pay.map((p) => resource(g, p)),
        receive: a.receive.map((p) => resource(g, p)),
        defer: a.defer,
      })
  }
}
export function* products(row: Fact | Order): Generator<ProductId> {
  if ('product' in row && row.product !== '*' && row.product !== 'gold') yield row.product
  if (row.type === 'exchange') {
    for (const p of [...row.pay, ...row.receive]) if (p.product !== 'gold') yield p.product
  }
}
