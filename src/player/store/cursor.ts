/** @file 选中身份与行号分开。脚本插入或删掉一行后优先寻找同一个键。 */
import type { Game, StoreSelection, Text } from '../../engine/index.ts'
import type { StoreRow, StorefrontOptions, StoreLayout } from './model.ts'
import { storeLayout } from './layout.ts'
import { storeRows } from './pages.ts'
interface Cursor {
  page: string
  index: number
  key?: string
}

/** @internal 只在切页、输入或账本变化时生成行，绘制不会调用价格脚本。 */
export class StoreCursor {
  private stack: Cursor[] = [{ page: 'home', index: 0 }]
  readonly game: Game
  readonly id: string
  readonly options: StorefrontOptions
  rows: readonly StoreRow[] = []
  layout: StoreLayout
  constructor(g: Game, id: string, o: StorefrontOptions) {
    this.game = g
    this.id = id
    this.options = o
    this.layout = this.plan()
  }
  private plan() {
    const l = this.options.layout?.(this.game, this.page) ?? storeLayout()
    if (
      !l.rows.length ||
      ![
        ...l.rows,
        l.scene,
        l.list,
        l.info,
        l.body,
        l.yes,
        l.no,
        l.previous,
        l.next,
        l.more,
        l.back,
      ].every((r) => !!r && [r.x, r.y, r.w, r.h].every(Number.isFinite) && r.h > 0 && r.w > 0)
    )
      throw new RangeError('商店布局无效')
    return l
  }
  private get position() {
    return this.stack[this.stack.length - 1]
  }
  get page() {
    return this.position.page
  }
  get index() {
    return this.position.index
  }
  get row() {
    return this.rows[this.index]
  }
  get first() {
    const size = this.layout.rows.length
    return Math.floor(this.index / size) * size
  }
  get selection(): StoreSelection | undefined {
    const row = this.row
    return (
      row && {
        game: this.game,
        id: this.id,
        page: this.page,
        key: row.key,
        ...(row.stock === undefined ? {} : { stock: row.stock }),
      }
    )
  }
  get hint(): Text {
    if (!this.rows.length) return '@store.empty'
    return this.row?.detail ?? this.options.greeting ?? '@store.wait'
  }
  private focus(index: number) {
    const before = this.position.key
    this.position.index = index
    this.position.key = this.row?.key
    return before !== this.position.key
  }
  move(delta: number, byPage = false) {
    const n = this.rows.length
    if (!n) return false
    const size = this.layout.rows.length
    const total = Math.ceil(n / size)
    const page = (Math.floor(this.first / size) + total + delta) % total
    return this.focus(
      byPage ? Math.min(page * size + (this.index % size), n - 1) : (this.index + n + delta) % n,
    )
  }
  at(index: number) {
    return !!this.rows[index] && this.focus(index)
  }
  notify() {
    const selection = this.selection
    if (selection) this.game.events.emit('store:focus', selection, selection.key)
  }
  open(page: string) {
    if (!page) throw new TypeError('商店页缺少编号')
    this.stack.push({ page, index: 0 })
    this.layout = this.plan()
    this.refresh()
  }
  back() {
    if (this.stack.length < 2) return false
    this.stack.pop()
    this.layout = this.plan()
    this.refresh()
    return true
  }
  refresh() {
    this.rows = storeRows(this.game, this.options, this.page)
    const i = this.rows.findIndex((r) => r.key === this.position.key)
    return this.focus(i < 0 ? Math.max(0, Math.min(this.index, this.rows.length - 1)) : i)
  }
}
