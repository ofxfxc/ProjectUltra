import { gearRows, slotRows, type Entry } from './loadout.ts'
import type {
  Game,
  Point,
  Text,
  Slot,
  Panel,
  PanelContext,
  PanelPage as Page,
  PanelControls,
  PanelSelection,
  PanelTab,
} from '../engine/index.ts'
import type { Skin } from './battle.ts'
import { sfx, type Cue } from './audio.ts'
import type { Ink } from './paint.ts'
import { inventoryCards } from './inventory-cards.ts'
import { drawInventory } from './inventory-view.ts'
import { synchronous } from '../engine/events/diagnostics.ts'

/** @brief 用一个控制器处理选择、滚动、购买、出售、治疗和换装。 */
export class Inventory {
  private page?: Page
  private selected = 0
  private hero = 0
  private item = 0
  private browse = 0
  private notice: Text = ''
  private parent = 0
  private key?: string
  private parentKey?: string
  private store?: Game['shop']
  private readonly stack: { page: Page; index: number; key?: string }[] = []

  /** @brief 当前面板标识。 */
  get active() {
    return this.page
  }

  /** @brief 清空临时 UI 状态，保留剧情进度。 */
  reset() {
    this.page = this.key = this.parentKey = undefined
    this.store = undefined
    this.stack.length = 0
    this.notice = ''
    this.selected = this.hero = this.item = this.parent = this.browse = 0
  }

  private context(game: Game): PanelContext {
    return { game, page: this.page!, hero: this.hero, item: this.item }
  }
  private read(game: Game) {
    const context = this.context(game)
    const { page } = context
    const title =
      page === 'shop'
        ? (game.shop?.name ?? '')
        : page.startsWith('user:')
          ? ''
          : game.i18n.t('bag.' + page, { hero: game.party[this.hero].name })
    const panel: Panel = Object.freeze({
      title,
      items: Object.freeze(this.entries(game).map((e) => Object.freeze(e))),
    })
    return game.panels.sample(panel, context)
  }
  /** @brief 读取面板标题用于调试器、辅助标签或独立宿主。 */
  title(game: Game) {
    return this.page ? game.i18n.resolve(this.read(game).title) : undefined
  }
  private position(list: readonly Entry[]) {
    const kept = this.key ? list.findIndex((e) => e.key === this.key) : -1
    return kept < 0 ? Math.max(0, Math.min(list.length - 1, this.selected)) : kept
  }
  private focus(g: Game, list: readonly Entry[], index: number) {
    const entry = list[index]
    this.selected = index
    if (this.key === entry?.key) return
    this.key = entry?.key
    this.notice = ''
    if (entry) g.events.emit('panel:focus', { ...this.context(g), entry, index }, entry.key)
  }
  private enter(g: Game, page: Page, selected = 0, key?: string, member = this.hero) {
    if (this.page) g.events.emit('panel:close', this.context(g), this.page)
    else this.store = g.shop
    this.page = page
    this.hero = this.browse = member
    this.selected = selected
    this.key = undefined
    this.notice = ''
    g.events.emit('panel:open', this.context(g), page)
    const list = this.read(g).items
    const previous = key ? list.findIndex((row) => row.key === key) : -1
    this.focus(g, list, previous < 0 ? this.position(list) : previous)
    sfx('menu')
  }
  private close(g: Game) {
    if (this.page) g.events.emit('panel:close', this.context(g), this.page)
    if (g.shop && g.shop === this.store) g.closeShop()
    this.reset()
    sfx('back')
  }

  private confirm(game: Game, entry: Entry) {
    const selected = { ...this.context(game), index: this.selected, entry }
    game.events.request(
      'panel:before',
      selected,
      (approved) => this.accept(game, entry, approved),
      entry.key,
    )
  }

  private accept(game: Game, entry: Entry, selected: PanelSelection) {
    if (this.page !== selected.page || game.shop !== this.store || game.battle) return
    const list = this.read(game).items
    const index = list.findIndex((row) => row.key === entry.key)
    if (index < 0) {
      this.focus(game, list, this.position(list))
      return
    }
    this.selected = index
    const current = list[index]
    if (current.disabled) return this.result(false, '', 'error')
    if (this.page === 'shop') {
      this.parent = this.selected
      this.parentKey = entry.key
    }
    let active = true
    const check = () => {
      if (!active || this.page !== selected.page) throw new Error('页面导航只在本次确认回调内有效')
    }
    const controls: PanelControls = {
      ...this.context(game),
      open: (page) => {
        check()
        if (!/^user:.+/.test(page)) throw new TypeError('自定义页面须以 user: 开头')
        this.stack.push({ page: selected.page, index: this.selected, key: this.key })
        this.enter(game, page)
      },
      back: () => {
        check()
        this.back(game)
      },
      close: () => {
        check()
        this.close(game)
      },
      notice: (text) => {
        check()
        this.notice = text
      },
    }
    try {
      synchronous(current.accept(controls))
      active = false
      game.events.emit('panel:after', { ...selected, index, entry: current }, current.key)
    } catch (error) {
      game.diagnostics.fault('panel', 'accept', error, entry.key, game.events.current)
      this.result(false, '', 'error')
    } finally {
      active = false
    }
  }

  private result(ok: boolean, msg: Text, cue: Cue) {
    this.notice = ok ? msg : '@bag.error'
    sfx(ok ? cue : 'error')
  }

  private entries(g: Game): Entry[] {
    const tr = g.i18n
    const gear = g.project.gear ?? []
    const shop = g.shop
    if (this.page?.startsWith('user:')) return []
    if (this.page === 'shop' && shop) {
      const rows: Entry[] = [
        {
          key: 'buy',
          label: tr.t('bag.buy'),
          meta: tr.t('bag.stock'),
          accept: () => this.enter(g, 'buy'),
        },
        {
          key: 'sell',
          label: tr.t('bag.sell'),
          meta: tr.t('bag.recycle'),
          accept: () => this.enter(g, 'sell'),
        },
      ]
      if (shop.heal !== undefined)
        rows.push({
          key: 'heal',
          label: tr.t('bag.rest'),
          meta: g.quote('heal') + ' G',
          accept: () => this.result(g.heal(), '@bag.well', 'heal'),
        })
      rows.push({ key: 'exit', label: tr.t('bag.exit'), meta: '', accept: () => this.back(g) })
      return rows
    }
    if ((this.page === 'buy' || this.page === 'sell') && shop) {
      const buy = this.page === 'buy'
      return shop.stock.map((p, i) => {
        const price = g.quote(buy ? 'buy' : 'sell', i)!
        const thing = 'item' in p ? g.bag[p.item] : gear[p.gear]
        const count = 'item' in p ? g.bag[p.item].count : g.gear[p.gear]
        return {
          key: this.page + '/' + i,
          label: tr.resolve(thing.name) + ' ×' + count,
          hint: 'gear' in p ? gear[p.gear].hint : undefined,
          muted: buy ? g.gold < price : !count,
          meta: price + ' G',
          accept: () =>
            this.result(
              buy ? g.buy(i) : g.sell(i),
              { key: buy ? 'bag.bought' : 'bag.sold', values: { item: thing.name } },
              'buy',
            ),
        }
      })
    }
    if (this.page === 'recruits')
      return g.recruits.map((r) => ({
        key: 'recruit/' + r.id,
        label: r.state === 'unknown' ? '???' : tr.resolve(r.name),
        meta:
          r.state === 'joined'
            ? tr.t('bag.joined')
            : r.state === 'lost'
              ? tr.t('bag.lost')
              : r.count + ' / ' + r.need,
        accept: () => {
          this.notice =
            r.state === 'joined' && r.note
              ? r.note
              : {
                  key: 'bag.tally',
                  values: {
                    spared: r.spared,
                    pacified: r.pacified,
                    frozen: r.frozen,
                    defeated: r.defeated,
                  },
                }
          sfx('ok')
        },
      }))
    if (this.page === 'target')
      return g.party.map((h, i) => ({
        key: 'target/' + i,
        member: i,
        label: tr.resolve(h.name),
        meta: h.hp + ' / ' + h.maxHp,
        accept: () => {
          const ok = g.use(this.item, i)
          if (ok) this.enter(g, 'bag', this.item, 'item/' + this.item)
          this.result(
            ok,
            { key: 'bag.used', values: { hero: h.name, item: g.bag[this.item].name } },
            'heal',
          )
        },
      }))
    if (this.page === 'slot')
      return slotRows(g, this.hero, this.item, (slot) => this.wear(g, this.item, slot))
    if (this.page === 'gear')
      return gearRows(g, this.hero, (id) => {
        const slot = gear[id].slot
        if (!g.fits(this.hero, id, slot)) return this.result(false, '', 'error')
        if (slot === 'armor' && g.slots.includes('armor2')) {
          if (!g.gear[id] && !g.slots.some((s) => g.equipped[this.hero][s] === id))
            return this.result(false, '', 'error')
          this.item = id
          const worn = g.equipped[this.hero]
          const second =
            worn.armor !== id &&
            worn.armor !== undefined &&
            (worn.armor2 === id || worn.armor2 === undefined)
          this.enter(g, 'slot', second ? 1 : 0)
        } else this.wear(g, id, slot)
      })
    return g.bag.map((p, i) => ({
      key: 'item/' + i,
      label: tr.resolve(p.name) + ' ×' + p.count,
      meta: p.heal ? 'HP +' + p.heal : tr.t('bag.combat'),
      accept: () => {
        if (!p.count || !p.heal) {
          this.result(false, '', 'error')
          return
        }
        this.item = i
        this.enter(g, 'target')
      },
    }))
  }

  private wear(g: Game, id: number, slot: Slot) {
    const take = g.equipped[this.hero][slot] === id
    const ok = take ? g.unequip(this.hero, slot) : g.equip(this.hero, id, slot)
    if (ok && this.page === 'slot') this.enter(g, 'gear', id, 'gear/' + id)
    this.result(
      ok,
      {
        key: take ? 'bag.off' : 'bag.on',
        values: { hero: g.party[this.hero].name, item: g.project.gear![id].name },
      },
      'equip',
    )
  }

  private back(g: Game) {
    const prev = this.stack.pop()
    if (prev) this.enter(g, prev.page, prev.index, prev.key)
    else if (this.page === 'slot') this.enter(g, 'gear', this.item, 'gear/' + this.item)
    else if (this.page === 'target') this.enter(g, 'bag', this.item, 'item/' + this.item)
    else if (this.page === 'sell' || this.page === 'buy')
      this.enter(g, 'shop', this.parent, this.parentKey)
    else this.close(g)
  }

  private tabs(g: Game, dir: number) {
    const count = g.party.length + (g.recruits.length ? 2 : 1)
    const index = this.page === 'bag' ? 0 : this.page === 'recruits' ? count - 1 : this.hero + 1
    const next = (index + dir + count) % count
    const guide = next > g.party.length
    this.tab(g, next === 0 ? 'bag' : guide ? 'recruits' : 'gear', guide ? 0 : Math.max(0, next - 1))
  }

  private tab(g: Game, to: PanelTab['to'], member: number) {
    const ctx = this.context(g)
    g.events.request(
      'panel:tab',
      { ...ctx, to, member },
      (next) => {
        if (
          this.page !== ctx.page ||
          this.hero !== ctx.hero ||
          g.battle ||
          g.shop !== this.store ||
          g.world.dialogue
        )
          return
        if (
          !['gear', 'bag', 'recruits'].includes(next.to) ||
          (next.to === 'gear' && (!Number.isSafeInteger(next.member) || !g.party[next.member])) ||
          (next.to === 'recruits' && !g.recruits.length)
        )
          return this.result(false, '', 'error')
        this.enter(g, next.to, 0, undefined, next.to === 'gear' ? next.member : 0)
      },
      to,
    )
  }

  private visible(g: Game, list: readonly Entry[]) {
    const equipment = this.page === 'gear' || this.page === 'slot'
    const focus = equipment ? this.hero : list[this.position(list)]?.member
    return inventoryCards(g, this.page!, focus, this.browse)
  }

  /** @brief 当前可见卡片。单纯读取不会切换页面、改变选项或发出事件。 */
  cards(g: Game) {
    return this.page ? this.visible(g, this.read(g).items) : []
  }

  private pickCard(g: Game, list: readonly Entry[], point: Point) {
    const cards = this.visible(g, list)
    const { x, y } = point
    const turn = g.party.length > 3 && x >= 76 && x < 318 && y >= 316 && y <= 350
    const target = cards
      .reverse()
      .find(({ style: r }) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
    if (!turn && !target) return false
    const count = Math.ceil(g.party.length / 3)
    const dir = x < 197 ? -1 : 1
    const page = ((cards[0]?.first ?? 0) / 3 + dir + count) % count
    const index = target?.index ?? page * 3
    if (this.page === 'gear' || (target && (this.page === 'bag' || this.page === 'recruits'))) {
      if (this.page !== 'gear' || index !== this.hero) this.tab(g, 'gear', index)
    } else if (this.page !== 'slot') {
      if (!target && list[this.position(list)]?.member === undefined) {
        this.browse = index
        sfx('move')
        return true
      }
      // 插件可以重排或隐藏部分队员。跳过没有关联行的页，不用可见行号推断成员。
      for (let skip = 0; skip < (target ? 1 : count - 1); skip++) {
        const group = (page + skip * dir + count) % count
        const row = list.findIndex(
          (r) =>
            r.member !== undefined &&
            !!g.party[r.member] &&
            (target ? r.member === index : Math.floor(r.member / 3) === group),
        )
        if (row < 0) continue
        this.focus(g, list, row)
        sfx('move')
        break
      }
    }
    return true
  }

  /** @brief 面板打开期间消费动作，阻止角色移动。 */
  handle(g: Game, pressed: ReadonlySet<string>, point?: Point): boolean {
    if (this.page && (g.shop !== this.store || g.battle || (!g.shop && g.world.dialogue))) {
      g.events.emit('panel:close', this.context(g), this.page)
      this.reset()
      return true
    }
    if (g.shop && !this.page) {
      this.enter(g, 'shop')
      return true
    }
    if (!this.page) {
      if (pressed.has('menu') && !g.battle && !g.world.dialogue) {
        this.enter(g, 'bag')
        return true
      }
      return false
    }
    if (
      point &&
      !pressed.has('back') &&
      !pressed.has('menu') &&
      this.pickCard(g, this.read(g).items, point)
    )
      return true
    if (pressed.has('back') || pressed.has('menu') || (point && point.y > 350)) {
      this.back(g)
      return true
    }
    if (this.page === 'gear' || this.page === 'bag' || this.page === 'recruits') {
      if (pressed.has('right') || pressed.has('left') || (point && point.y < 103)) {
        this.tabs(g, pressed.has('left') || (point && point.x < 384) ? -1 : 1)
        return true
      }
    }
    const panel = this.read(g)
    const list = panel.items
    if (this.page.startsWith('user:') && !list.length && !panel.title) {
      // 扩展在子页可见时卸载。逐层退回仍有提供者的页面，防止本次按键穿透。
      this.back(g)
      return true
    }
    const oldKey = this.key
    this.focus(g, list, this.position(list))
    if (!list.length || oldKey !== this.key) return true
    const pages = Math.ceil(list.length / 5)
    if (
      pages > 1 &&
      (pressed.has('next') ||
        pressed.has('previous') ||
        (point && point.x >= 340 && point.y >= 320 && point.y <= 350))
    ) {
      const delta = pressed.has('previous') || (point && point.x < 515) ? -1 : 1
      this.focus(g, list, ((Math.floor(this.selected / 5) + delta + pages) % pages) * 5)
      sfx('move')
      this.notice = ''
      return true
    }
    const dir = Number(pressed.has('down')) - Number(pressed.has('up'))
    if (dir) {
      this.focus(g, list, (this.selected + dir + list.length) % list.length)
      this.notice = ''
      sfx('move')
    }
    if (point) {
      const target = Math.floor((point.y - 111) / 42) + 5 * Math.floor(this.selected / 5)
      if (
        point.x < 345 ||
        point.x > 700 ||
        target < 0 ||
        !list[target] ||
        point.y < 111 ||
        point.y >= 321
      )
        return true
      this.focus(g, list, target)
    }
    if (pressed.has('ok') || point) this.confirm(g, list[this.selected])
    return true
  }

  /** @brief 绘制不会发出选择、换页、聚焦等信号。 */
  draw(c: Ink, g: Game, skin: Skin, t: number) {
    if (!this.page) return
    const panel = this.read(g)
    drawInventory(
      c,
      g,
      skin,
      t,
      panel,
      this.page,
      this.visible(g, panel.items),
      this.item,
      this.position(panel.items),
      this.notice,
    )
  }
}
