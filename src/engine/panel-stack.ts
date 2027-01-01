/** @file 可嵌套的自定义列表导航。没有输入、帧时钟、画布或浏览器存储依赖。 */
import type { Game } from './game.ts'
import type { GameScope } from './events/game-events.ts'
import type { Text } from './i18n.ts'
import { invokeEntry, validatePanel, type Panel, type PanelContext, type PanelEntry } from './panels.ts'

/** @brief 应用自建页面，与背包和商店共用 game.panels 及 panel:* 事件。 */
export type CustomPage = `user:${string}`
type Frame = { page: CustomPage; index: number; key?: string; notice?: Text }
/** @brief 只读绘制模型。index 对空列表为 -1，读取不会提交选择或发送焦点事件。 */
export interface PanelView extends Panel {
  page: CustomPage
  index: number
  notice?: Text
}
/** @brief accepted 表示回调已正常返回。延后写入等结果应另听对应业务事件。 */
export type PanelResult = 'accepted' | 'disabled' | 'cancelled' | 'stale' | 'failed' | 'busy'
type Build = (page: CustomPage, game: Game) => Panel

/** @brief 以行键保持焦点和父页位置。读取时重新计算列表，确认前再次按键查找。 */
export class PanelStack {
  private readonly owner: GameScope
  private readonly game: Game
  private readonly build: Build
  private readonly frames: Frame[] = []
  private switching = false
  private leaving?: Frame
  private accepting = false
  /** @param owner 活动或对象的作用域。销毁时关闭面板，离开后借出的导航对象失效。 */
  constructor(game: Game, build: Build, owner: GameScope = game.scope) {
    if (game.events !== owner.events || owner.disposed) throw TypeError('页面需要同一游戏的有效作用域')
    this.owner = owner
    this.game = game
    this.build = build
    owner.own(() => this.close())
  }
  private get top() {
    return this.frames.at(-1)
  }
  /** @brief 当前页或 undefined。 */
  get page() {
    return this.top?.page
  }
  /** @brief 按返回次序保留的层数，含当前页面。 */
  get depth() {
    return this.frames.length
  }
  private context(page: CustomPage): PanelContext {
    return { game: this.game, page, hero: 0, item: 0 }
  }
  private sample(f: Frame) {
    const panel = this.build(f.page, this.game)
    validatePanel(panel)
    const items = Object.freeze(panel.items.map((row) => Object.freeze({ ...row })))
    return this.game.panels.sample(Object.freeze({ title: panel.title, items }), this.context(f.page))
  }
  /** @brief 返回本次绘制的只读数据，键被移除时只回落到相邻位置，不执行替代项。 */
  view(): PanelView | undefined {
    const f = this.top
    if (!f) return
    const { items, title } = this.sample(f)
    const kept = f.key ? items.findIndex((row) => row.key === f.key) : -1
    return {
      page: f.page,
      title,
      items,
      index: kept >= 0 ? kept : Math.min(items.length - 1, f.index),
      notice: f.notice,
    }
  }
  private focus(frame: Frame, entries: readonly PanelEntry[], index: number) {
    if (frame !== this.top || this.owner.disposed) return
    const entry = entries[index]
    frame.index = Math.max(0, index)
    if (frame.key === entry?.key) return
    frame.key = entry?.key
    frame.notice = undefined
    if (entry)
      this.game.events.emit('panel:focus', { ...this.context(frame.page), index, entry }, entry.key)
  }
  private switch(push?: Frame, all = false) {
    if (this.switching || this.owner.disposed) return
    this.switching = true
    try {
      const old = this.top
      if (old) {
        this.leaving = old
        this.game.events.emit('panel:close', this.context(old.page), old.page)
        this.leaving = undefined
      }
      if (this.owner.disposed) return
      if (push) this.frames.push(push)
      else if (all) this.frames.length = 0
      else this.frames.pop()
      const frame = this.top
      if (!frame) return
      this.game.events.emit('panel:open', this.context(frame.page), frame.page)
      const view = this.view()
      if (view) {
        frame.key = undefined
        this.focus(frame, view.items, view.index)
      }
    } finally {
      this.leaving = undefined
      this.switching = false
    }
  }
  /** @brief 推入页面，首次进入可用稳定键选中指定行。 */
  open(page: CustomPage, key?: string) {
    if (typeof page !== 'string' || !/^user:.+/.test(page)) throw TypeError('自定义页面须以 user: 开头')
    if (this.depth >= 64) throw RangeError('嵌套面板超过 64 层')
    this.switch({ page, index: 0, key })
  }
  /** @brief 恢复父页的焦点。根页返回时关闭整个栈。 */
  back() {
    this.switch()
  }
  /** @brief 清理所有页面。作用域失效时不会再次开放导航。 */
  close() {
    if (!this.owner.disposed) return this.switch(undefined, true)
    const old = this.top
    this.frames.length = 0
    if (old && old !== this.leaving)
      this.game.events.emit('panel:close', this.context(old.page), old.page)
  }
  /** @brief 在当前页留下提示。切换焦点会清空。 */
  notice(text: Text) {
    if (this.top) this.top.notice = text
  }
  /** @brief 按当前排列循环移动。传 0 只同步列表变化。 */
  move(delta: number) {
    if (!Number.isSafeInteger(delta)) throw RangeError('移动步数无效')
    const f = this.top,
      v = this.view()
    if (!f || !v) return
    const n = v.items.length
    this.focus(f, v.items, n ? (v.index + (delta % n) + n) % n : -1)
  }
  /** @brief 直接到达目标行，负数从末尾倒数。越界夹到首尾，不逐个触发路过的焦点。 */
  seek(index: number) {
    if (!Number.isSafeInteger(index)) throw RangeError('目标行号无效')
    const f = this.top
    if (!f) return
    const { items } = this.sample(f)
    const n = items.length
    this.focus(f, items, index < 0 && n ? Math.max(0, n + index) : Math.min(index, n - 1))
  }
  /** @brief 确认指定行或当前行。指定步长时只调节可调行，确认事件后按稳定键再次检查。 */
  choose(key = this.top?.key, step?: -1 | 1): PanelResult {
    if (step !== undefined && step !== -1 && step !== 1) throw RangeError('调节方向无效')
    if (this.accepting || this.switching) return 'busy'
    const f = this.top
    if (!f) return 'stale'
    this.accepting = true
    try {
      const { game } = this,
        { items } = this.sample(f)
      const index = items.findIndex((e) => e.key === key)
      if (index < 0) {
        this.move(0)
        return 'stale'
      }
      if (step && !items[index].adjustable) return 'stale'
      this.focus(f, items, index)
      if (f !== this.top) return 'stale'
      const action = { ...this.context(f.page), ...(step && { step }) }
      const selected = { ...action, entry: items[index], index }
      return (
        game.events.request(
          'panel:before',
          selected,
          (): PanelResult => {
            const valid = () => this.top === f && !this.owner.disposed
            if (!valid()) return 'stale'
            const fresh = this.sample(f).items
            const into = fresh.findIndex((e) => e.key === key)
            if (into < 0) {
              this.move(0)
              return 'stale'
            }
            const entry = fresh[into]
            if (step && !entry.adjustable) return 'stale'
            this.focus(f, fresh, into)
            if (!valid()) return 'stale'
            if (entry.disabled) return 'disabled'
            return invokeEntry({ ...action, index: into, entry }, valid, {
              open: (p, key) => this.open(p, key),
              back: () => this.back(),
              close: () => this.close(),
              notice: (t) => this.notice(t),
            })
              ? 'accepted'
              : 'failed'
          },
          key,
        ) ?? 'cancelled'
      )
    } finally {
      this.accepting = false
    }
  }
}
