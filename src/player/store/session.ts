/** @file 一次进店的交互状态。确认使用玩家看到的报价，提交前不信任缓存的行号。 */
import type { Activity, Game, StoreSelection, Text } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { sfx, type Cue } from '../audio.ts'
import type { StoreRow, StorefrontOptions, StoreView, StoreActions } from './model.ts'
import { StoreCursor } from './cursor.ts'
import { StoreSpeech } from './speech.ts'
import { pageTitle } from './pages.ts'

type LineState = {
  from: StoreSelection
  lines: readonly Text[]
  index: number
  voice?: number
  heard?: (g: Game) => void
}
type Pending = { from: StoreSelection; terms: NonNullable<StoreRow['confirm']> }
type Mode = StoreView['mode']

/** @internal 活动只保存当前问题和正在阅读的页。读档回到此店首页，不会自动支付。 */
export class StoreSession implements StoreActions {
  readonly game: Game
  readonly activity: Activity
  readonly cursor: StoreCursor
  readonly speech: StoreSpeech
  private request?: Pending
  private story?: LineState
  private toast?: { text: Text; until: number }
  private dirty = false
  private extra = false
  yes = true
  constructor(g: Game, id: string, options: StorefrontOptions, activity: Activity) {
    this.game = g
    this.activity = activity
    this.cursor = new StoreCursor(g, id, options)
    this.speech = new StoreSpeech(options)
    activity.scope.on('campaign:after', ({ data }) => {
      if (data.campaign === g) this.dirty = true
    })
    activity.scope.on('locale:change', () => {
      this.dirty = true
      this.reset()
    })
    activity.scope.on('shop:close', ({ data }) => {
      if (data.world === g.world && data.id === id) activity.finish()
    })
    this.cursor.refresh()
    this.hint(true, true)
    this.sound('menu')
  }
  get mode(): Mode {
    return this.story ? 'talk' : this.request ? 'confirm' : this.extra ? 'detail' : 'list'
  }
  get asking() {
    return this.mode === 'confirm' && this.speech.complete && this.speech.part + 1 === this.speech.parts
  }
  get view(): StoreView {
    const c = this.cursor,
      s = this.speech
    return {
      game: this.game,
      id: c.id,
      time: this.activity.elapsed,
      page: c.page,
      title: pageTitle(this.game, c.page),
      layout: c.layout,
      rows: c.rows,
      index: c.index,
      first: c.first,
      mode: this.mode,
      selection: c.selection,
      yes: this.yes,
      letters: s.letters,
      shown: s.shown,
      part: s.part,
      parts: s.parts,
      speaking: s.speaking,
      face: s.face,
      complete: s.complete,
      notice: this.toast && this.game.i18n.resolve(this.toast.text),
    }
  }
  sound(cue: Cue, voice?: number) {
    synchronous((this.cursor.options.sound ?? sfx)(cue, voice))
  }
  private reset() {
    this.story = this.request = this.toast = undefined
    this.yes = true
    this.extra = false
  }
  private hint(focus = false, animate = false) {
    const c = this.cursor,
      o = c.options
    this.speech.set(
      this.game.i18n.resolve(c.hint),
      c.layout.body,
      animate ? (o.speed ?? 30) : undefined,
      o.voice,
    )
    if (focus) c.notify()
  }
  focused() {
    this.reset()
    this.hint(true)
    this.sound('move')
  }
  open = (page: string) => {
    this.reset()
    this.cursor.open(page)
    this.hint(true)
  }
  leave = () => {
    this.game.closeShop()
  }
  notice = (text: Text) => {
    this.toast = { text, until: this.activity.elapsed + 2.6 }
  }
  say = (lines: readonly Text[], heard?: (g: Game) => void, voice?: number) => {
    const from = this.cursor.selection
    if (!from || !lines.length || !Array.isArray(lines)) throw new TypeError('店主对白为空')
    this.reset()
    this.story = { from, lines: lines.slice(), index: 0, voice, heard }
    this.read()
  }
  private read() {
    const t = this.story!,
      c = this.cursor,
      opt = c.options
    const e = this.game.events.emit(
      'store:line',
      {
        ...t.from,
        index: t.index,
        text: t.lines[t.index],
        voice: t.voice ?? opt.voice ?? 0,
        speed: opt.speed ?? 30,
      },
      t.from.key,
    )
    if (this.story !== t || this.activity.scope.disposed) return
    const { text, voice, speed } = e.data
    this.speech.set(this.game.i18n.resolve(text), c.layout.body, speed, voice)
  }
  more() {
    const s = this.speech
    if (this.mode === 'list') {
      if (s.parts < 2) return
      this.extra = true
      this.toast = undefined
    }
    if (s.advance()) {
      this.sound('move')
      return
    }
    if (this.request) return
    const t = this.story
    if (t && ++t.index < t.lines.length) {
      this.read()
      return
    }
    this.reset()
    if (t) {
      synchronous(t.heard?.(this.game))
      this.game.events.emit('store:heard', t.from, t.from.key)
    }
    if (!this.activity.scope.disposed) this.hint(this.cursor.refresh())
  }
  back() {
    const c = this.cursor
    const menu = this.mode === 'list'
    this.reset()
    if (menu && !c.back()) this.leave()
    else this.hint(menu || c.refresh())
    this.sound('back')
  }
  tick(dt: number) {
    if (this.game.world.shop !== this.cursor.id || !this.game.shop) {
      this.activity.finish()
      return
    }
    if (this.dirty && this.mode === 'list') {
      this.dirty = false
      this.hint(this.cursor.refresh())
    }
    if (this.toast && this.toast.until <= this.activity.elapsed) this.toast = undefined
    const voice = this.speech.tick(dt)
    if (voice !== undefined) this.sound('talk', voice)
  }
  /** @brief 同一按键只执行一次，回调打开新活动或切店后不再消费原操作。 */
  choose() {
    const c = this.cursor,
      request = this.request,
      g = this.game,
      events = g.events
    const from = request?.from ?? c.selection
    if (!from) {
      this.back()
      return
    }
    const terms = request?.terms ?? c.row?.confirm
    const stage = request ? 'commit' : terms ? 'ask' : 'choose'
    const before = events.emit('store:before', { ...from, stage }, from.key)
    events.causedBy(before.id, () => {
      let reason: Text | undefined,
        success = false
      const active = () => this.activity.active && g.world.shop === from.id
      if (!before.cancelled && active()) {
        const changed = c.refresh()
        const row = c.row
        if (
          changed ||
          !row ||
          from.page !== c.page ||
          from.key !== row.key ||
          from.stock !== row.stock ||
          terms?.token !== row.confirm?.token ||
          (terms &&
            row.confirm &&
            g.i18n.resolve(terms.question) !== g.i18n.resolve(row.confirm.question))
        ) {
          reason = '@store.changed'
        } else if (row.blocked) reason = row.blocked
        else if (stage === 'ask' && row.confirm) {
          this.reset()
          this.request = { from, terms: { ...row.confirm } }
          this.speech.set(g.i18n.resolve(row.confirm.question), c.layout.body)
          success = true
        } else {
          this.reset()
          const result = row.select(this)
          synchronous(result)
          success = result !== false
          if (success && active() && this.mode === 'list') {
            this.dirty = false
            this.hint(c.refresh())
          }
        }
      }
      if (!success && !this.activity.scope.disposed) {
        this.reset()
        this.notice(reason ?? '@store.denied')
        this.hint(c.refresh() || reason === '@store.changed')
      }
      this.sound(success ? (stage === 'commit' ? 'buy' : 'ok') : 'error')
      events.emit('store:result', { ...from, stage, success }, from.key)
    })
  }
}
