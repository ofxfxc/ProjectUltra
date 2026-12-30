import { gearRows, slotRows, type Entry } from './loadout.ts'
import type { Game, Point, Text, Slot } from '../engine/index.ts'
import type { Skin } from './battle.ts'
import { sfx, type Cue } from './audio.ts'
import { frame, text, stamp, type Ink } from './paint.ts'

type Page = 'shop' | 'bag' | 'gear' | 'target' | 'buy' | 'sell' | 'recruits' | 'slot'

/** @brief 用一个控制器处理选择、滚动、购买、出售、治疗和换装。 */
export class Inventory {
  private page?: Page
  private selected = 0
  private hero = 0
  private item = 0
  private notice: Text = ''
  private parent = 0

  /** @brief 当前面板标识。 */
  get active() {
    return this.page
  }

  /** @brief 清空临时 UI 状态，保留剧情进度。 */
  reset() {
    this.page = undefined
    this.notice = ''
    this.selected = this.hero = this.item = this.parent = 0
  }

  private enter(page: Page, selected = 0) {
    this.page = page
    this.selected = selected
    this.notice = ''
    sfx('menu')
  }

  private result(ok: boolean, msg: Text, cue: Cue) {
    this.notice = ok ? msg : '@bag.error'
    sfx(ok ? cue : 'error')
  }

  private entries(g: Game): Entry[] {
    const tr = g.i18n
    const gear = g.project.gear ?? []
    const shop = g.shop
    if (this.page === 'shop' && shop) {
      const rows: Entry[] = [
        { label: tr.t('bag.buy'), meta: tr.t('bag.stock'), accept: () => this.enter('buy') },
        { label: tr.t('bag.sell'), meta: tr.t('bag.recycle'), accept: () => this.enter('sell') },
      ]
      if (shop.heal !== undefined)
        rows.push({
          label: tr.t('bag.rest'),
          meta: g.quote('heal') + ' G',
          accept: () => this.result(g.heal(), '@bag.well', 'heal'),
        })
      rows.push({ label: tr.t('bag.exit'), meta: '', accept: () => this.back(g) })
      return rows
    }
    if ((this.page === 'buy' || this.page === 'sell') && shop) {
      const buy = this.page === 'buy'
      return shop.stock.map((p, i) => {
        const price = g.quote(buy ? 'buy' : 'sell', i)!
        const thing = 'item' in p ? g.bag[p.item] : gear[p.gear]
        const count = 'item' in p ? g.bag[p.item].count : g.gear[p.gear]
        return {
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
        label: tr.resolve(h.name),
        meta: h.hp + ' / ' + h.maxHp,
        accept: () => {
          const ok = g.use(this.item, i)
          if (ok) this.enter('bag', this.item)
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
          this.enter('slot', second ? 1 : 0)
        } else this.wear(g, id, slot)
      })
    return g.bag.map((p, i) => ({
      label: tr.resolve(p.name) + ' ×' + p.count,
      meta: p.heal ? 'HP +' + p.heal : tr.t('bag.combat'),
      accept: () => {
        if (!p.count || !p.heal) {
          this.result(false, '', 'error')
          return
        }
        this.item = i
        this.enter('target')
      },
    }))
  }

  private wear(g: Game, id: number, slot: Slot) {
    const take = g.equipped[this.hero][slot] === id
    const ok = take ? g.unequip(this.hero, slot) : g.equip(this.hero, id, slot)
    if (ok && this.page === 'slot') this.enter('gear', id)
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
    if (this.page === 'slot') this.enter('gear', this.item)
    else if (this.page === 'target') this.enter('bag', this.item)
    else if (this.page === 'sell' || this.page === 'buy') this.enter('shop', this.parent)
    else {
      if (g.shop) g.closeShop()
      this.reset()
      sfx('back')
    }
  }

  private tabs(g: Game, dir: number) {
    const count = g.party.length + (g.recruits.length ? 2 : 1)
    const index = this.page === 'bag' ? 0 : this.page === 'recruits' ? count - 1 : this.hero + 1
    const next = (index + dir + count) % count
    const guide = next > g.party.length
    this.hero = guide ? 0 : Math.max(0, next - 1)
    this.enter(next === 0 ? 'bag' : guide ? 'recruits' : 'gear')
  }

  /** @brief 面板打开期间消费动作，阻止角色移动。 */
  handle(g: Game, pressed: ReadonlySet<string>, point?: Point): boolean {
    if (g.shop && !this.page) this.enter('shop')
    if (!this.page) {
      if (pressed.has('menu') && !g.battle && !g.world.dialogue) {
        this.enter('bag')
        return true
      }
      return false
    }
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
    const list = this.entries(g)
    if (!list.length) return true
    const pages = Math.ceil(list.length / 5)
    if (
      pages > 1 &&
      (pressed.has('next') ||
        pressed.has('previous') ||
        (point && point.x >= 340 && point.y >= 320 && point.y <= 350))
    ) {
      const delta = pressed.has('previous') || (point && point.x < 515) ? -1 : 1
      this.selected = ((Math.floor(this.selected / 5) + delta + pages) % pages) * 5
      sfx('move')
      this.notice = ''
      return true
    }
    const dir = Number(pressed.has('down')) - Number(pressed.has('up'))
    if (dir) {
      this.selected = (this.selected + dir + list.length) % list.length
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
      this.selected = target
    }
    if (pressed.has('ok') || point) {
      if (this.page === 'shop') this.parent = this.selected
      list[this.selected].accept()
    }
    return true
  }

  /** @brief 绘制队伍属性和当前页的五个操作。 */
  draw(c: Ink, g: Game, skin: Skin, t: number) {
    const shop = g.shop
    const gold = '#ffe166'
    const hero = g.party[this.hero]
    const tr = g.i18n
    const title =
      this.page === 'shop' ? tr.resolve(shop?.name ?? '') : tr.t('bag.' + this.page, { hero: hero.name })
    c.fillStyle = '#040010c9'
    c.fillRect(0, 0, 768, 432)
    frame(c, 54, 36, 660, 360, 'white', '#000', 4)
    const tabs = this.page === 'gear' || this.page === 'bag' || this.page === 'recruits'
    text(c, tabs ? '◀   ' + title + '   ▶' : (title ?? ''), 382, 73, 24, gold, 'center', 422)
    text(c, g.gold + ' G', 681, 73, 22, gold, 'right')
    g.party.slice(0, 3).forEach((h, i) => {
      const y = 109 + i * 78
      const color = skin.colors[i] ?? '#eee'
      frame(
        c,
        76,
        y,
        242,
        72,
        (this.page === 'gear' || this.page === 'slot') && i === this.hero ? color : '#39314f',
        '#0d0b17',
      )
      skin.drawParty(c, i, 117, y + 67, t, h.hp ? 'idle' : 'ko')
      text(c, tr.resolve(h.name), 158, y + 23, 21, color, 'left')
      text(c, h.hp + '/' + h.maxHp, 306, y + 23, 18, 'white', 'right')
      text(
        c,
        tr.t('bag.stats', { atk: h.attack, def: h.defense ?? 0 }),
        158,
        y + 50,
        18,
        '#c2b9d9',
        'left',
      )
    })
    const start = 5 * Math.floor(this.selected / 5)
    const rows = this.entries(g)
    if (!rows.length) text(c, tr.t('bag.empty'), 514, 156, 22)
    rows.slice(start, start + 5).forEach((r, i) => {
      const y = 131 + i * 42
      const active = this.selected === start + i
      if (active)
        stamp(
          c,
          ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
          336,
          y - 6,
          2,
          '#ff263e',
        )
      text(
        c,
        r.label,
        362,
        y,
        21,
        active ? gold : r.muted ? '#8f8b9d' : '#fff',
        'left',
        this.page === 'slot' ? 218 : 174,
      )
      text(
        c,
        r.meta,
        681,
        y,
        18,
        r.muted ? '#8f8b9d' : active ? gold : '#c8d4eb',
        'right',
        this.page === 'slot' ? 94 : 142,
      )
    })
    if (rows.length > 5)
      text(
        c,
        tr.t('bag.page', { page: 1 + start / 5, total: Math.ceil(rows.length / 5) }),
        516,
        335,
        17,
        gold,
      )
    if (this.page === 'slot') text(c, tr.resolve(g.project.gear![this.item].name), 515, 247, 23, gold)
    const hint = rows[this.selected]?.hint
    text(
      c,
      tr.resolve(this.notice) || (hint ? tr.resolve(hint) : tr.t(tabs ? 'bag.tabs' : 'bag.help')),
      384,
      367,
      19,
      '#c9c2eb',
      'center',
      610,
    )
  }
}
