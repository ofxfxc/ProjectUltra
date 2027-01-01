/** @file 物资编辑的独立工作副本和历史。只在应用时改动剧本，选择页签和预演不写入历史。 */
import { Journal } from '../journal.ts'
import type { Draft } from '../../project/draft.ts'
import type { Translation } from '../../project/schema.ts'
import {
  newSupplies,
  stockSizes,
  type Supplies,
  type Counter,
  type Supply,
  type Garment,
  type Gift,
} from '../../project/supplies/model.ts'
import { readSupplies } from '../../project/supplies/read.ts'
import { checkSupplies } from '../../project/supplies/check.ts'
import { products } from '../../project/logic/stock.ts'
import { districts, scenery } from '../../project/atlas.ts'

export const sheets = ['settings', 'items', 'gear', 'shops'] as const
export type Sheet = (typeof sheets)[number]
export type Section = Exclude<Sheet, 'settings'>
type Entry = Supply | Garment | Counter
interface Frame {
  book: Supplies
  sheet: Sheet
  index: number
}

const names = (zh: string, en: string, ja: string): Translation => ({ 'zh-CN': zh, en, ja })
export function nextNumber(book: Supplies) {
  let next = book.nextId ?? 1
  for (const { id } of [...book.items, ...book.gear, ...book.shops])
    if (id !== 'tea') next = Math.max(next, Number(id.split('-')[1]) + 1)
  return next
}
function draftEntry(section: Section, n: number): Entry {
  const title = (a: string, b: string, c: string) => names(a + n, b + ' ' + n, c + n)
  switch (section) {
    case 'items':
      return {
        id: `item-${n}`,
        kind: 'supply',
        name: title('补给', 'Supply', '補給品'),
        count: 0,
        heal: 12,
        tp: 0,
      }
    case 'gear':
      return {
        id: `gear-${n}`,
        slot: 'armor',
        name: title('护具', 'Armor', '防具'),
        count: 0,
        attack: 0,
        defense: 2,
      }
    case 'shops':
      return { id: `shop-${n}`, name: title('店铺', 'Shop', '売店'), stock: [] }
  }
}
/** @brief 枚举引用者，避免移除仍被柜台、物件或战斗使用的条目。 */
export function users(d: Draft, book: Supplies, id: string) {
  const refs = new Set<string>()
  for (const [room, page] of districts(d))
    for (const rule of page.logic ?? []) {
      for (const row of [...rule.tests, ...rule.actions])
        for (const product of products(row)) if (product === id) refs.add(room + '/' + rule.id)
    }
  for (const p of scenery(d)) if (p.shop === id || p.gift === id) refs.add(p.id)
  for (const s of book.shops)
    if (
      s.stock.some((p) => p.product === id) ||
      s.front?.formulas.some((f) => [...f.pay, ...f.receive].some((p) => p.product === id))
    )
      refs.add(s.id)
  const points = (r?: { gift: Gift }) => r?.gift === id
  for (const g of d.lineups ?? []) {
    if (Object.values(g.settlement ?? {}).some((p) => points(p.reward))) refs.add(g.id)
    for (const [k, v] of Object.entries(g.payouts ?? {}))
      if (Object.values(v).some((p) => points(p.reward))) refs.add(g.id + '/' + k)
  }
  return [...refs]
}

/** @brief 当前选中行、交叉引用与可回滚编辑操作。 */
export class SupplyBook extends Journal<Frame> {
  private readonly root: Draft
  constructor(root: Draft, target?: string) {
    super({
      book: root.supplies ? structuredClone(root.supplies) : newSupplies(),
      sheet: 'settings',
      index: 0,
    })
    this.root = root
    if (target)
      for (const section of ['items', 'gear', 'shops'] as const) {
        const n = this.data[section].findIndex((v) => v.id === target)
        if (n !== -1) this.select(section, n)
      }
  }
  get data() {
    return this.state.book
  }
  get sheet() {
    return this.state.sheet
  }
  get index() {
    return this.state.index
  }
  get list(): readonly Entry[] {
    return this.sheet === 'settings' ? [] : this.data[this.sheet]
  }
  get entry(): Entry | undefined {
    return this.list[this.index]
  }
  get references() {
    return this.entry ? users(this.root, this.data, this.entry.id) : []
  }
  get used() {
    return this.data.items.reduce((n, p) => n + (p.kind === 'key' ? 0 : p.count), 0)
  }
  get available() {
    return (
      this.sheet !== 'settings' &&
      this.list.length < stockSizes[this.sheet] &&
      nextNumber(this.data) < 1000000000
    )
  }
  get problem() {
    try {
      this.checked()
    } catch (e) {
      return e instanceof Error ? e.message : String(e)
    }
  }
  select(sheet: Sheet, index = 0) {
    this.split()
    this.state.sheet = sheet
    this.state.index = Math.max(0, Math.min(index, this.list.length - 1))
  }
  private checked() {
    const supplies = readSupplies(this.data)
    checkSupplies({ ...this.root, supplies })
    return supplies
  }
  save(d: Draft) {
    const supplies = this.checked()
    checkSupplies({ ...d, supplies })
    d.supplies = supplies
  }
  edit(write: (s: Supplies, i: number) => void, group?: string) {
    const next = structuredClone(this.state)
    write(next.book, next.index)
    if (JSON.stringify(next.book) === JSON.stringify(this.data)) return false
    return this.commit(next, group)
  }
  add(copy = false) {
    if (!this.available || this.sheet === 'settings' || (copy && !this.entry)) return false
    const next = structuredClone(this.state)
    const id = nextNumber(next.book)
    next.book.nextId = id + 1
    const value = draftEntry(this.sheet, id)
    const list: Entry[] = next.book[this.sheet]
    const row = copy ? structuredClone(this.entry!) : value
    row.id = value.id
    if (copy && 'count' in row) row.count = 0
    next.index = list.push(row) - 1
    return this.commit(next)
  }
  shift(delta: -1 | 1) {
    const to = this.index + delta
    if (this.sheet === 'settings' || !this.list[to]) return false
    const next = structuredClone(this.state)
    const list: Entry[] = next.book[this.sheet]
    ;[list[to], list[this.index]] = [list[this.index], list[to]]
    next.index = to
    return this.commit(next)
  }
  remove() {
    if (this.sheet === 'settings' || !this.entry || this.references.length) return false
    const next = structuredClone(this.state)
    next.book.nextId = nextNumber(next.book)
    const list = next.book[this.sheet]
    list.splice(this.index, 1)
    next.index = Math.min(this.index, Math.max(0, list.length - 1))
    return this.commit(next)
  }
}
