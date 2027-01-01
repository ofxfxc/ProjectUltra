/** @file 在剧情实例中打开标题页。暂停底层输入和时钟，只在事件派发结束后读档或重开。 */
import { visualEffects } from '../visuals.ts'
import type { Activity, ActivityEnd, ActivityInput, Text, Game } from '../../engine/index.ts'
import type { Ink } from '../paint.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import type { Player } from '../index.ts'
import { present } from '../activity.ts'
import { sfx, type Cue } from '../audio.ts'
import { styles } from '../styles.ts'
import { fileRows, titlePages, type TitleActions } from './pages.ts'
import { TitleMenu } from './menu.ts'
import {
  titleLayout,
  titleCapacity,
  titleHit,
  type TitleLayout,
  type TitleContext,
  type TitleStyle,
  type TitleView,
} from './layout.ts'
import { paintTitle } from './view.ts'

/** @brief 作者可单独替换画面、排版、声音或用 game.panels 注入自定义流程。 */
export interface TitleOptions
  extends Partial<
    Pick<TitleActions, 'mode' | 'profile' | 'languages' | 'language' | 'credits' | 'transfer'>
  > {
  subtitle?: Text
  version?: string
  style?: TitleStyle
  /** @brief 固定动画首帧，不影响键盘和指针导航。 */
  still?: boolean
  /** @brief 只替换底图。页面和各行由 layers.title 与 layers.titleRow 控制。 */
  art?: (v: TitleView) => void
  sound?: false | ((cue: Cue) => void)
  end?: (event: ActivityEnd) => void
}

const sessions = new WeakMap<Activity, TitleMenu>()
/** @brief 供宿主辅助文字和调试器查询，只能查看已有的菜单。 */
export function titlePanel(activity?: Activity) {
  return activity ? sessions.get(activity)?.stack.view() : undefined
}

function context(m: TitleMenu, o: TitleOptions, elapsed: number): TitleContext | undefined {
  const panel = m.stack.view()
  if (!panel) return
  const { game } = m
  const groups = panel.page === titlePages.load && m.pages > 1
  const group = Math.floor(m.offset / fileRows)
  const titleRows = titleCapacity(panel)
  const sections = Math.max(1, Math.ceil(panel.items.length / titleRows))
  const files = groups && sections === 1
  return {
    game,
    panel,
    mode: m.host.mode,
    time: o.still || visualEffects(game.events, 'title').reduceMotion ? 0 : elapsed,
    depth: m.stack.depth,
    listening: m.listening,
    page: files ? group : Math.floor(Math.max(0, panel.index) / titleRows),
    pages: files ? m.pages : sections,
    ...(groups && !files && { group: { page: group, pages: m.pages } }),
    file: m.preview(panel.items[panel.index]?.key),
    subtitle: o.subtitle ? game.i18n.resolve(o.subtitle) : undefined,
    version: o.version,
  }
}
function layout(v: TitleContext, o: TitleOptions) {
  return styles.title.resolve(v.game.events, titleLayout(v, o.style), v)
}

/**
 * @brief 在独立的预览实例上排版开场，不创建播放器、监听键盘或启动游戏循环。
 * @details 仍会派发该实例的 panel 事件。关闭预览时调用 dispose，宿主拥有 game。
 */
export function titlePreview(game: Game, options: TitleOptions = {}) {
  const scope = game.scope.fork()
  try {
    const menu = new TitleMenu(
      game,
      { ...options, mode: 'start', load: () => {}, restart: () => {} },
      scope,
    )
    return {
      draw(c: Ink, time = 0) {
        if (scope.disposed) return
        const v = context(menu, options, time)
        const art = options.art
        if (v)
          paintTitle(
            { ...v, c, layout: layout(v, options) },
            art ? (x) => synchronous(art(x)) : undefined,
          )
      },
      dispose: () => scope.dispose(),
    }
  } catch (error) {
    scope.dispose()
    throw error
  }
}

/**
 * @brief 打开一个全屏剧情活动，返回值可由作者提前取消。空白点击不确认，已消失的键不会替换成相邻操作。
 * @param player 使用剧情模式的播放器。普通开局在 player.start 前调用。
 * @param options 可用 start 开始新作品，menu 返回当前旅程，load 从游玩中直接进入读档。
 */
export function titleScreen(player: Player, options: TitleOptions = {}): Activity {
  const game = player.game
  if (player.mode !== 'world' || game.scope.disposed) throw Error('标题页需要有效的剧情实例')
  const play = (cue: Cue) => {
    if (options.sound !== false) synchronous((options.sound ?? sfx)(cue))
  }
  let menu: TitleMenu
  let waiting = false
  let shown: { page: string; layout: TitleLayout } | undefined
  const mode = options.mode ?? 'start'
  // panel:before、activity:input 和游戏主循环都可能仍在栈上。先锁住命令，离开这个同步调用栈后再恢复。
  function later(a: Activity, slot?: number) {
    if (waiting) return
    waiting = true
    menu.stack.notice('@title.busy')
    queueMicrotask(() => {
      waiting = false
      if (!a.active || a.scope.disposed || player.game !== game || player.mode !== 'world') {
        if (!a.scope.disposed) menu.stack.notice('')
        return
      }
      try {
        if (slot === undefined) {
          player.reset()
          return
        }
        const data = game.checkpoints.read(slot)
        if (data && player.restore(data)) {
          if (options.profile && slot < options.profile.files.slots) options.profile.select(slot)
          return
        }
        menu.refresh(false)
        menu.stack.notice('@title.bad')
        play('error')
      } catch (error) {
        a.fail('load', error)
      }
    })
  }
  function input({ activity: a, pressed, pointer }: ActivityInput) {
    if (waiting) return
    const s = menu.stack
    if (menu.listening) {
      if (pressed.has('back') || (pressed.has('ok') && (pointer || player.input.device === 'touch'))) {
        menu.back()
        play('back')
      }
      return
    }
    if (!pressed.size && s.page) {
      s.move(0)
      return
    }
    const v = context(menu, options, a.elapsed)
    if (!v) {
      a.finish()
      return
    }
    const { panel } = v
    const ok = pressed.has('ok')
    const tap =
      ok && pointer
        ? titleHit(shown?.page === panel.page ? shown.layout : layout(v, options), pointer)
        : undefined
    if (pressed.has('back') || tap === 'back') {
      menu.back()
      if (!s.page) a.cancel()
      play('back')
      return
    }
    const dy = Number(pressed.has('down')) - Number(pressed.has('up'))
    const dx =
      Number(pressed.has('right') || tap === 'next') - Number(pressed.has('left') || tap === 'previous')
    if (dy) {
      if (
        panel.page === titlePages.load &&
        menu.pages > 1 &&
        ((dy === 1 && panel.index === panel.items.length - 1) || (dy === -1 && panel.index === 0))
      ) {
        menu.turn(dy, dy === -1 ? -1 : 0)
      } else s.move(dy)
      play('move')
      return
    }
    const paging = tap === 'next' || tap === 'previous'
    if (dx && (paging || !panel.items[panel.index]?.adjustable)) {
      if (v.pages <= 1) return
      const files = panel.page === titlePages.load && menu.pages > 1
      const titleRows = titleCapacity(panel)
      const index = v.page + dx
      if (files && (!v.group || index < 0 || index >= v.pages)) {
        menu.turn(dx, dx < 0 ? { lastPage: titleRows } : 0)
      } else {
        const next = (index + v.pages) % v.pages
        s.seek(next * titleRows + (panel.index % titleRows))
      }
      play('move')
      return
    }
    if (!dx && !ok) {
      s.move(0)
      return
    }
    const hit = typeof tap === 'object' ? tap : undefined
    if (ok && pointer && !hit) return
    const key = hit?.key ?? panel.items[panel.index]?.key
    if (!key) return
    const result = menu.choose(hit?.key, hit?.direction ?? dx)
    if (result === 'failed') s.notice('@bag.error')
    if (result !== 'cancelled') play(result === 'accepted' ? (dx ? 'move' : 'ok') : 'error')
    if (!s.page && !a.scope.disposed) a.finish(key)
  }
  return present(game.scope, {
    id: 'title',
    opaque: true,
    start(a) {
      if (mode === 'start' && options.profile && player.controls)
        player.controls.configure(options.profile.controls)
      menu = new TitleMenu(
        game,
        {
          ...options,
          mode,
          controls: player.controls,
          load: (slot) => later(a, slot),
          restart: () => later(a),
        },
        a.scope,
      )
      sessions.set(a, menu)
      a.scope.own(() => sessions.delete(a))
    },
    step: input,
    draw(c, a) {
      const v = context(menu, options, a.elapsed)
      if (!v) return
      const boxes = layout(v, options)
      shown = { page: v.panel.page, layout: boxes }
      const art = options.art
      paintTitle({ ...v, c, layout: boxes }, art ? (x) => synchronous(art(x)) : undefined)
    },
    end: options.end,
  })
}
