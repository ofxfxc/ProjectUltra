/** @file 一家店的标价和可选治疗。商品编号与展示顺序分离。 */
import {
  stockLimits as limits,
  stockSizes as sizes,
  type Counter,
  type ProductId,
} from '../../project/supplies/model.ts'
import { keycap, part } from '../inputs.ts'
import { options } from '../dom.ts'
import { grid, controls, type Form } from './fields.ts'
export function shopForm(ui: Form, shop: Counter, host: HTMLElement) {
  const { tr, book: b, locale, draw } = ui
  const { numeric, toggle, note } = controls(ui)
  const heal = toggle('rest', tr('goods.rest'), shop.heal !== undefined, (s, i, on) => {
    if (on) s.shops[i].heal = 10
    else delete s.shops[i].heal
  })
  host.append(
    shop.heal === undefined
      ? heal
      : grid(
          heal,
          numeric('cost', 'goods.cost', shop.heal, limits.price, (s, i, v) => (s.shops[i].heal = v)),
        ),
  )
  const catalog = [...b.data.items, ...b.data.gear],
    names = new Map(catalog.map((r) => [r.id, r.name[locale].trim() || r.id]))
  const open = catalog.filter((r) => !shop.stock.some((p) => p.product === r.id))
  host.append(part('h3', '', tr('goods.stock') + '   ' + shop.stock.length))
  if (!catalog.length) host.append(note('goods.noStock'))
  if (open.length && shop.stock.length < sizes.stock) {
    const pick = part('select'),
      row = part('div', 'goods-picker')
    pick.id = 'goods-product'
    pick.setAttribute('aria-label', tr('goods.product'))
    options(
      pick,
      open.map((r) => r.id),
      (_, i) => names.get(open[i].id)!,
    )
    const add = keycap(tr('goods.list'), tr('goods.list'), () => {
      b.edit((s, i) => s.shops[i].stock.push({ product: pick.value as ProductId, price: 10 }))
      draw()
    })
    add.id = 'goods-list'
    row.append(pick, add)
    host.append(row)
  }
  shop.stock.forEach(({ product, price }, j) => {
    const row = part('div', 'goods-sale')
    const description = part('div', 'goods-good')
    description.append(part('strong', '', names.get(product) ?? product), part('code', '', product))
    const remove = keycap('×', tr('goods.unlist'), () => {
      b.edit((s, i) => s.shops[i].stock.splice(j, 1))
      draw()
    })
    remove.id = 'goods-unlist-' + j
    row.append(
      description,
      numeric(
        'price-' + j,
        'goods.price',
        price,
        limits.price,
        (s, i, n) => (s.shops[i].stock[j].price = n),
      ),
      remove,
    )
    host.append(row)
  })
  host.append(note('goods.useShop'))
}
