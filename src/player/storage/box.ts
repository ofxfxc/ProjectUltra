/** @file 把同一寄存界面挂接到地图、菜单、存档点或作者选择的活动中。 */
import {
  topActivity,
  type Activity,
  type ActivityEnd,
  type Game,
  type GameScope,
} from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { present } from '../activity.ts'
import { sfx, type Cue } from '../audio.ts'
import type { Ink } from '../paint.ts'
import { Shelf, type StorageRules } from './contents.ts'
import {
  size,
  storageHit,
  storageLayout,
  type StorageLayout,
  type StoragePage,
  type StorageRow,
} from './layout.ts'
import { paintStorage } from './view.ts'

/** @brief 默认每次移动一件。可自定绘制、热区、音效、是否显示或禁止某种物品。 */
export interface StorageOptions extends StorageRules {
  layout?: (page: StoragePage, base: StorageLayout) => StorageLayout
  draw?: (c: Ink, page: StoragePage, layout: StorageLayout, next: () => void) => void
  sound?: false | ((cue: Cue) => void)
  start?: (activity: Activity) => void
  end?: (result: ActivityEnd) => void
}

/** @brief 开启寄存活动。地图或上级活动暂停，退出后原位继续。可将存档点的作用域作为 owner。 */
export function storageBox(game: Game, options: StorageOptions, owner: GameScope = game.world.scene) {
  const shelf = new Shelf(game, options)
  const play = (cue: Cue) => {
    if (options.sound !== false) synchronous((options.sound ?? sfx)(cue))
  }
  const layout = (v: StoragePage) => {
    const base = storageLayout(v),
      result = options.layout?.(v, base)
    synchronous(result)
    return result ?? base
  }
  function act(activity: Activity, row: StorageRow) {
    if (topActivity(game.events) !== activity) return
    const { item, side, id, count } = row
    const selection = { game, item, side, id, count }
    const request = { ...selection, amount: 1 }
    const target = String(item)
    const before = game.events.emit('storage:before', request, target)
    const amount = request.amount
    game.events.causedBy(before.id, () => {
      if (!activity.active) return
      const current = shelf.page(activity.elapsed).columns[shelf.current]
      const live = current.rows[current.index]
      const valid = !before.cancelled && live?.key === row.key && topActivity(game.events) === activity
      const action = side === 'pending' ? 'collect' : side === 'pocket' ? 'deposit' : 'withdraw'
      const success =
        valid &&
        !live.blocked &&
        Number.isSafeInteger(amount) &&
        amount > 0 &&
        game.stock[action](item, amount)
      if (activity.active) {
        const page = shelf.page(activity.elapsed)
        shelf.focus(page.columns[page.current].index, page)
        shelf.notice = success
          ? { key: 'storage.' + action, values: { item: game.bag[item].name, n: amount } }
          : valid && live.blocked
            ? live.blocked
            : '@storage.denied'
        play(success ? 'ok' : 'error')
      }
      game.events.emit('storage:result', { ...selection, amount, success }, target)
    })
  }
  return present(owner, {
    id: 'storage/' + options.id,
    start(activity) {
      synchronous(options.start?.(activity))
      if (!activity.active) return
      const p = shelf.page(0)
      shelf.focus(
        0,
        p,
        p.claimsOnly || !p.columns[0].rows.length || p.columns[1].rows[0]?.side === 'pending' ? 1 : 0,
      )
      play('menu')
    },
    step({ activity, pressed, pointer }) {
      if (!pressed.size) return
      const v = shelf.page(activity.elapsed),
        ok = pressed.has('ok')
      const tap = ok && pointer ? storageHit(layout(v), pointer) : undefined
      if (pressed.has('back') || pressed.has('menu') || tap === 'back') {
        play('back')
        activity.finish()
        return
      }
      if (ok && pointer && !tap) return
      const column = tap?.column ?? (pressed.has('left') ? 0 : pressed.has('right') ? 1 : v.current)
      const list = v.columns[column]
      if (tap && 'line' in tap && tap.line !== undefined) {
        const n = list.page * size + tap.line
        if (!list.rows[n]) return
        const entry = shelf.focus(n, v, column)
        if (entry) act(activity, entry)
        return
      }
      const turn = tap?.turn ?? Number(pressed.has('next')) - Number(pressed.has('previous'))
      if (turn) {
        const page = (list.page + turn + list.pages) % list.pages
        shelf.focus(page * size, v, column)
        play('move')
        return
      }
      const delta = Number(pressed.has('down')) - Number(pressed.has('up'))
      if (delta || tap || column !== v.current) {
        shelf.focus(list.index + delta, v, column)
        play('move')
        return
      }
      if (ok) {
        const row = list.rows[list.index]
        if (row && !shelf.focused(row.key)) {
          shelf.focus(list.index, v)
          play('move')
        } else if (row) act(activity, row)
        else play('error')
      }
    },
    draw(c, a) {
      const p = shelf.page(a.elapsed),
        boxes = layout(p)
      const next = () => paintStorage(c, p, boxes)
      if (options.draw) synchronous(options.draw(c, p, boxes, next))
      else next()
    },
    end: options.end,
  })
}
