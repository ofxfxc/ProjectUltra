/** @file 从创作目录生成公开队伍经济系统。场景和战后结算通过编号解析到当前目录下标。 */
import { frontPhrases } from './front.ts'
import { I18n, describeItem } from '../../../engine/index.ts'
import { playerMessages } from '../../../player/index.ts'
import type { Game, GameSave, Gear, Item, Product, Reward, Shop } from '../../../engine/index.ts'
import type { Locale, Translation } from '../schema.ts'
import type { Supply, Garment, Supplies, ProductId } from './model.ts'

const key = (id: string) => 'stock.' + id
interface EntryText {
  id: string
  name: Translation
  hint?: Translation
}
/** @brief 词条、翻译检查与单语发布共用遍历。 */
export function* supplyPhrases(book: Supplies) {
  yield* frontPhrases(book)
  const entries: EntryText[] = [...book.items, ...book.gear, ...book.shops]
  for (const { id, name, hint } of entries) {
    yield { id, field: 'name' as const, words: name, required: true }
    if (hint) yield { id, field: 'hint' as const, words: hint, required: false }
  }
}
export function supplyLines(book: Supplies | undefined, tag: Locale) {
  const lines: Record<string, string> = {}
  if (!book) return lines
  const tr = new I18n(tag, playerMessages)
  for (const part of frontPhrases(book)) lines[part.key] = part.words[tag].trim() || part.id
  for (const entry of [...book.items, ...book.gear, ...book.shops]) {
    const k = key(entry.id)
    lines[k] = entry.name[tag].trim() || entry.id
    if (!('hint' in entry) || !entry.hint) continue
    const describe = () =>
      'slot' in entry
        ? [
            entry.attack ? tr.t('bag.attack', { n: entry.attack }) : '',
            entry.defense ? tr.t('bag.defense', { n: entry.defense }) : '',
          ]
            .filter(Boolean)
            .join(' · ')
        : entry.kind === 'key'
          ? tr.t('storage.key')
          : entry.kind === 'material'
            ? tr.t('storage.material')
            : describeItem(tr, item(entry))
    lines[k + '.hint'] = entry.hint[tag].trim() || describe() || lines[k]
  }
  return lines
}
function item(s: Supply): Item {
  const { id, kind, count, heal, tp, all, cleanse, reviveOnly, pocketOnly } = s
  return {
    id,
    name: '@' + key(id),
    kind,
    count,
    heal,
    ...(s.fieldHeal !== undefined ? { fieldHeal: s.fieldHeal } : {}),
    tp,
    all,
    cleanse,
    reviveOnly,
    pocketOnly,
    ...(s.hint ? { hint: '@' + key(id) + '.hint' } : {}),
  }
}
function gear(g: Garment): Gear {
  const { id, slot, attack, defense, count, wearers, reach = 0, tp = 0, time = 0 } = g
  return {
    id,
    slot,
    attack,
    defense,
    count,
    name: '@' + key(id),
    ...(wearers ? { wearers: [...wearers] } : {}),
    ...(g.hint ? { hint: '@' + key(id) + '.hint' } : {}),
    ...(reach || tp || time
      ? { grazeBonus: { reach: reach / 100, tp: tp / 100, time: time / 100 } }
      : {}),
  }
}
/** @brief 早期创作页只有茶。遇到未知旧目录必须显式迁移，不能按猜测重排。 */
function teaEdition(s: GameSave) {
  if (!s.campaign.itemIds && s.items.length === 1) s.campaign.itemIds = ['tea']
  if (!s.campaign.gearIds && s.campaign.gear.length === 0) s.campaign.gearIds = []
}
export function compileSupplies(s: Supplies | undefined) {
  if (!s) return { items: [{ name: '@tea', count: 2, heal: 30, tp: 8 }] }
  const items = s.items.map(item),
    equipment = s.gear.map(gear)
  const shops: Record<string, Shop> = {}
  for (const counter of s.shops) {
    const stock = counter.stock.map(({ product, price, limit, returns }): Product => {
      const offer =
        limit === undefined
          ? { price }
          : {
              price,
              quota: { id: counter.id + '/' + product, max: limit, ...(returns ? { returns } : {}) },
            }
      const i = items.findIndex((v) => v.id === product)
      if (i >= 0) return { item: i, ...offer }
      const g = equipment.findIndex((v) => v.id === product)
      if (g === -1) throw new RangeError(counter.id + ' → ' + product)
      return { gear: g, ...offer }
    })
    shops[counter.id] = {
      name: '@' + key(counter.id),
      stock,
      ...(counter.heal !== undefined ? { heal: counter.heal } : {}),
    }
  }
  return {
    items,
    gear: equipment,
    gold: s.gold,
    inventory: { ...s.inventory },
    armorSlots: s.armorSlots,
    shops,
    migrations: [teaEdition],
  }
}

/** @brief 老版热茶使用原始下标。启用目录后必须精确匹配稳定编号，旧掉落绝不能变成其他物品。 */
export function productReward(game: Game | undefined, id: ProductId, count: number): Reward {
  if (id === 'tea' && (!game || (game.bag[0]?.id === undefined && game.bag[0]?.name === '@tea')))
    return { item: 0, count }
  const item = game?.itemIndex(id) ?? -1
  if (item >= 0) return { item, count }
  const gear = game?.gearIndex(id) ?? -1
  if (gear >= 0) return { gear, count }
  throw new RangeError('物资目录缺少 ' + id)
}
