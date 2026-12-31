/** @file 从队伍账本生成寄存页面。绘制与按键共享相同的筛选与选项身份。 */
import { fieldHint } from '../item-hint.ts'
import type { Game, StorageSelection, Text } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { size, type StorageColumn, type StorageRow, type StoragePage } from './layout.ts'

/** @brief 寄存地点的筛选参数。filter 返回 false 隐藏一行，block 返回原因时可查看但不可转移。 */
export interface StorageRules {
  id: string
  title?: Text
  claimsOnly?: boolean
  filter?: (row: StorageSelection) => boolean
  block?: (row: StorageSelection) => Text | undefined
}

interface Cursor {
  index: number
  key?: string
}
export class Shelf {
  private readonly game: Game
  private readonly rules: StorageRules
  private readonly cursors: [Cursor, Cursor] = [{ index: 0 }, { index: 0 }]
  current: 0 | 1 = 0
  notice?: Text
  constructor(game: Game, rules: StorageRules) {
    this.game = game
    this.rules = rules
  }
  page(time: number): StoragePage {
    const game = this.game,
      { id, title, filter, block } = this.rules
    const box = game.stock.storage,
      hand = game.stock.pocket
    const claimsOnly = !!this.rules.claimsOnly || !box.capacity
    const left: StorageRow[] = [],
      right: StorageRow[] = [],
      pending: StorageRow[] = []
    function append(side: StorageSelection['side'], item: number, count: number, rows: StorageRow[]) {
      if (!count) return
      const view = Object.freeze({ game, id, side, item, count })
      if (filter) {
        const show = filter(view)
        synchronous(show)
        if (!show) return
      }
      const entry = game.bag[item]
      const hint = fieldHint(game.i18n, entry)
      const reason = block?.(view)
      synchronous(reason)
      const disabled =
        side === 'pocket'
          ? claimsOnly
            ? '@storage.readOnly'
            : entry.pocketOnly
              ? '@storage.personal'
              : !box.available
                ? '@storage.boxFull'
                : undefined
          : !hand.available
            ? '@storage.handFull'
            : undefined
      rows.push(
        Object.freeze({
          ...view,
          key: side + '/' + item,
          label: game.i18n.resolve(entry.name),
          description: hint ? game.i18n.resolve(hint) : '',
          blocked: reason || disabled,
        }),
      )
    }
    for (let i = 0; i < game.bag.length; i++) {
      if (game.bag[i].kind === 'key') continue
      append('pocket', i, game.bag[i].count, left)
      if (!claimsOnly) append('storage', i, game.stock.stored(i), right)
      append('pending', i, game.stock.pending(i), pending)
    }
    const make = (i: 0 | 1, rows: StorageRow[]): StorageColumn => {
      const { key, index: old } = this.cursors[i]
      const kept = key ? rows.findIndex((r) => r.key === key) : -1
      const index = kept < 0 ? Math.max(0, Math.min(old, rows.length - 1)) : kept
      return Object.freeze({
        rows: Object.freeze(rows),
        index,
        space: i ? box : hand,
        page: Math.floor(index / size),
        pages: Math.max(1, Math.ceil(rows.length / size)),
      })
    }
    return {
      id,
      game,
      title: game.i18n.resolve(title ?? (claimsOnly ? '@storage.claims' : '@storage.title')),
      time,
      columns: [make(0, left), make(1, pending.concat(right))],
      current: this.current,
      notice: this.notice,
      claimsOnly,
    }
  }
  focused(key: string) {
    return this.cursors[this.current].key === key
  }
  focus(index: number, page: StoragePage, to = page.current) {
    const c = page.columns[to],
      oldCursor = this.cursors[to]
    const pos = c.rows.length ? (index + c.rows.length) % c.rows.length : 0
    const entry = c.rows[pos]
    const changed = to !== this.current || entry?.key !== oldCursor.key
    this.current = to
    this.cursors[to] = { index: pos, key: entry?.key }
    if (changed) {
      this.notice = undefined
      if (entry) this.game.events.emit('storage:focus', entry, String(entry.item))
    }
    return entry
  }
}
