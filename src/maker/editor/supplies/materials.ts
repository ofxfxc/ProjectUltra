/** @file 加工服务的两边分别列出扣除和发放内容。空的一边可用于赠礼或捐赠。 */
import type { Formula, Supplies } from '../../project/supplies/model.ts'
import { recipeLimit, stackLimit, type Parcel } from '../../project/logic/cargo.ts'
import { keycap, part } from '../inputs.ts'
import { controls, type Form } from './fields.ts'
/** @brief 将货币和背包装备放在同一个选择列表，和房间事件的交流资源使用相同编号。 */
export function materials(ui: Form, host: HTMLElement, f: Formula, at: number) {
  const { book, tr, locale, draw } = ui
  const { choice, numeric, toggle, note } = controls(ui)
  const labels = new Map<Parcel['product'], string>([['gold', tr('goods.gold')]])
  for (const p of [...book.data.items, ...book.data.gear])
    labels.set(p.id, p.name[locale].trim() || p.id)
  const recipe = (s: Supplies, i: number) => s.shops[i].front!.formulas[at]
  for (const side of ['pay', 'receive'] as const) {
    const title = tr(side === 'pay' ? 'goods.input' : 'goods.output')
    const heading = part('div', 'goods-selector')
    const add = keycap(
      tr('goods.addPart'),
      title,
      () => {
        book.edit((s, i) => {
          const rows = recipe(s, i)[side]
          if (rows.length >= recipeLimit) return
          const keys = [...labels.keys()]
          const product =
            keys.find(
              (id) => (side === 'pay' || id !== 'gold') && !rows.some((r) => r.product === id),
            ) ?? 'gold'
          rows.push({ product, units: 1 })
        })
        draw()
      },
      f[side].length >= recipeLimit,
    )
    add.id = 'goods-more-' + side
    heading.append(part('h3', '', title + ' · ' + f[side].length), add)
    host.append(heading)
    f[side].forEach((row, j) => {
      const id = side + '-' + j
      const line = part('div', 'goods-material')
      const remove = keycap(
        '−',
        tr('goods.remove') + ' · ' + title + ' ' + (j + 1),
        () => {
          book.edit((s, i) => recipe(s, i)[side].splice(j, 1))
          draw()
        },
        f.pay.length + f.receive.length === 1,
      )
      remove.id = 'goods-less-' + id
      line.append(
        choice(
          id,
          'goods.resource',
          row.product,
          [...labels.keys()],
          (s, i, v) => (recipe(s, i)[side][j].product = v),
          (v) => labels.get(v) ?? v,
        ),
        numeric(
          id + '-n',
          'goods.count',
          row.units,
          stackLimit,
          (s, i, v) => (recipe(s, i)[side][j].units = v),
        ),
        remove,
      )
      host.append(line)
    })
  }
  host.append(
    toggle('defer', tr('goods.defer'), f.defer, (s, i, v) => (recipe(s, i).defer = v), false),
    note('goods.tradeHint'),
  )
}
