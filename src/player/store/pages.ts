/** @file 将商店的货架、出售目录、配方、话题组合成可编排的页面。 */
import type { Game, Text } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { storageBox } from '../storage/box.ts'
import type { StoreRow, StoreRules } from './model.ts'
import { offers, rest, recipe } from './offers.ts'

const titles = new Map(
  Object.entries({
    buy: 'bag.buy',
    sell: 'bag.sell',
    pocket: 'storage.hand',
    storage: 'storage.box',
    weapon: 'store.weapon',
    armor: 'store.armor',
    talk: 'store.talk',
    craft: 'store.trade',
  }),
)

export function pageTitle(g: Game, page: string) {
  const key = titles.get(page)
  return key ? g.i18n.t(key) : page === 'home' ? g.i18n.t('store.services') : g.i18n.resolve(page)
}
function link(page: string, meta?: Text, detail?: Text): StoreRow {
  return { key: page, label: '@' + titles.get(page), meta, detail, select: ({ open }) => open(page) }
}
function standard(g: Game, rules: StoreRules, page: string): StoreRow[] {
  const topics = () => rules.topics?.filter((t) => !t.visible || t.visible(g)) ?? []
  const recipes = () => rules.recipes?.filter((r) => !r.visible || r.visible(g)) ?? []
  if (page === 'home') {
    const rows: StoreRow[] = []
    if (g.shop!.stock.length) rows.push(link('buy'), link('sell'))
    if (recipes().length) rows.push(link('craft'))
    if (topics().length) rows.push(link('talk'))
    const heal = rest(g)
    if (heal) rows.push(heal)
    if (rules.storage)
      rows.push({
        key: 'box',
        label: '@storage.title',
        detail: '@storage.hold',
        select: ({ activity }) => storageBox(g, { id: 'shop/' + g.world.shop }, activity.scope).active,
      })
    rows.push({ key: 'leave', label: '@bag.exit', select: ({ leave }) => leave() })
    return rows
  }
  if (page === 'sell') {
    return ['pocket', 'weapon', 'armor', 'storage'].flatMap((category) => {
      const count = offers(g, category).length
      if (!count) return []
      return [link(category, String(count), '@store.category')]
    })
  }
  if (page === 'talk')
    return topics().map((t) => ({
      key: 'talk/' + t.id,
      label: t.label,
      meta: t.read?.(g) ? '@store.seen' : undefined,
      select: ({ say }) => say(typeof t.lines === 'function' ? t.lines(g) : t.lines, t.heard, t.voice),
    }))
  if (page === 'craft') return recipes().map((r) => recipe(g, r))
  return ['buy', 'pocket', 'weapon', 'armor', 'storage'].includes(page) ? offers(g, page) : []
}

/** @brief 生成一次店主选单。扩展行缺键、重复或不可执行时，保留内置页面并写入诊断。 */
export function storeRows(g: Game, rules: StoreRules, page: string): readonly StoreRow[] {
  if (!g.shop) return []
  const rows = standard(g, rules, page)
  try {
    const out = rules.rows
      ? rules.rows(
          g,
          page,
          rows.map((r) => ({ ...r, confirm: r.confirm && { ...r.confirm } })),
        )
      : rows
    synchronous(out)
    if (!Array.isArray(out)) throw new TypeError('商店页面需要行数组')
    const keys = new Set<string>()
    for (const row of out) {
      if (
        !row ||
        typeof row.key !== 'string' ||
        !row.key ||
        keys.has(row.key) ||
        typeof row.select !== 'function' ||
        (!row.label && row.label !== '') ||
        (typeof row.label !== 'string' && typeof row.label.key !== 'string') ||
        (row.confirm && (!row.confirm.question || typeof row.confirm.token !== 'string'))
      )
        throw new TypeError('无效或重复的店主选项 ' + row?.key)
      keys.add(row.key)
    }
    return out
  } catch (error) {
    g.diagnostics.fault('store', 'store.rows', error, g.world.shop)
    const used = new Set<string>()
    return rows.filter((r) => !used.has(r.key) && used.add(r.key))
  }
}
