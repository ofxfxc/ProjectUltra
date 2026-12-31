/** @file 把存档点作为一项可中断的临时活动，关闭后原场景从暂停点继续。 */
import type { Activity, ActivityEnd, Game, GameScope, CheckpointInfo } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { storageBox, type StorageOptions } from '../storage/box.ts'
import { present } from '../activity.ts'
import { sfx, type Cue } from '../audio.ts'
import type { Ink } from '../paint.ts'
import { saveHit, saveLayout, type SaveLayout, type SavePage } from './layout.ts'
import { paintSavePoint } from './view.ts'

/** @brief 存档点行为和自定义界面。名称可用 @键名，位置函数返回最终文本。 */
export interface SavePointOptions {
  id: string
  title?: string
  /** @brief C 或点击打开寄存箱。省略时遵从项目入口设置，可按地点提供独立策略。 */
  storage?: boolean | Omit<StorageOptions, 'id'>
  location?: (room: string, game: Game) => string
  layout?: (page: SavePage, base: SaveLayout) => SaveLayout
  draw?: (c: Ink, page: SavePage, layout: SaveLayout, next: () => void) => void
  sound?: false | ((cue: Cue) => void)
  start?: (activity: Activity) => void
  end?: (result: ActivityEnd) => void
}

/** @brief 开启选槽、覆盖确认和完成提示。需要恢复体力时可在 start 使用 game.award。 */
export function savePoint(game: Game, options: SavePointOptions, owner: GameScope = game.world.scene) {
  const archive = game.checkpoints
  let selected = Math.max(0, archive.selected)
  let files: CheckpointInfo[] = []
  let state: SavePage['state'] = 'choose'
  const play = (cue: Cue) => {
    if (options.sound !== false) (options.sound ?? sfx)(cue)
  }
  const offersStorage = () =>
    options.storage === false
      ? false
      : (!!options.storage || game.stock.access === 'point') &&
        (!!game.stock.storage.capacity || game.bag.some((_, i) => !!game.stock.pending(i)))
  const page = () => Math.floor(selected / 3)
  const refresh = () => {
    selected = Math.min(selected, Math.max(0, archive.count - 1))
    const start = page() * 3
    files = Array.from({ length: Math.min(3, Math.max(0, archive.count - start)) }, (_, i) =>
      archive.inspect(start + i),
    )
  }
  const location = (room: string) => {
    if (options.location) return options.location(room, game)
    const key = 'map.' + room
    const value = game.i18n.t(key)
    return value === key ? room : value
  }
  function view(activity: Activity): SavePage {
    return {
      game,
      id: options.id,
      title: options.title ? game.i18n.resolve(options.title) : location(game.world.room.id),
      selected,
      page: page(),
      pages: Math.max(1, Math.ceil(archive.count / 3)),
      files,
      state,
      ...(offersStorage() ? { storage: true } : {}),
      time: activity.elapsed,
      location,
    }
  }
  const layout = (v: SavePage) => {
    const base = saveLayout(v)
    return options.layout?.(v, base) ?? base
  }
  function move(to: number) {
    state = 'choose'
    selected = to
    refresh()
    play('move')
  }
  function submit() {
    const current = files.find((f) => f.slot === selected)
    if (!current || current.state === 'invalid' || current.state === 'unavailable') {
      state = current?.state === 'invalid' ? 'invalid' : 'unavailable'
      refresh()
      play('error')
      return
    }
    if (current.state === 'ready' && state !== 'confirm') {
      state = 'confirm'
      play('ok')
      return
    }
    state = archive.save(options.id, selected, state === 'confirm')
    refresh()
    play(state === 'saved' ? 'save' : 'error')
  }
  return present(owner, {
    id: 'save/' + options.id,
    start(activity) {
      activity.scope.on('checkpoint:result', (e) => {
        if (e.target === options.id && e.data.result === 'saved') selected = e.data.slot
      })
      synchronous(options.start?.(activity))
      refresh()
      play('menu')
    },
    step({ activity, pressed, pointer }) {
      const ok = pressed.has('ok')
      const tap = ok && pointer ? saveHit(layout(view(activity)), pointer) : undefined
      const back = pressed.has('back') || tap === 'back'
      if (state === 'saved') {
        if (back || ok) activity.finish(selected)
        return
      }
      if (back) {
        play('back')
        if (state === 'confirm') state = 'choose'
        else activity.cancel()
        return
      }
      if (state !== 'confirm' && offersStorage() && (pressed.has('menu') || tap === 'storage')) {
        const settings = typeof options.storage === 'object' ? options.storage : {}
        storageBox(
          game,
          {
            sound: options.sound,
            ...settings,
            id: options.id,
            end: (e) => {
              if (activity.active) refresh()
              synchronous(settings.end?.(e))
            },
          },
          activity.scope,
        )
        return
      }
      const count = archive.count
      if (count) {
        const delta = Number(pressed.has('down')) - Number(pressed.has('up'))
        if (delta) return move((selected + delta + count) % count)
        const turn =
          Number(pressed.has('right') || tap === 'next') -
          Number(pressed.has('left') || tap === 'previous')
        if (turn && count > 3) {
          const pages = Math.ceil(count / 3)
          return move(Math.min(count - 1, ((page() + turn + pages) % pages) * 3 + (selected % 3)))
        }
      }
      if (!ok) return
      if (pointer) {
        if (typeof tap !== 'number' || !files[tap]) return
        if (files[tap].slot !== selected) move(files[tap].slot)
      }
      submit()
    },
    draw(c, activity) {
      const v = view(activity),
        boxes = layout(v)
      const next = () => paintSavePoint(c, v, boxes)
      if (options.draw) synchronous(options.draw(c, v, boxes, next))
      else next()
    },
    end: options.end,
  })
}
