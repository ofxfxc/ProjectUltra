import type { Game, Point } from '../engine/index.ts'
import type { Skin } from './battle.ts'
import { sfx, type Cue } from './audio.ts'
import { frame, text, stamp, type Ink } from './paint.ts'

type Page = 'shop' | 'bag' | 'gear' | 'target' | 'buy' | 'sell'
type Entry = { label: string; meta: string; accept: () => void }

/** @brief 用一个控制器处理选择、滚动、购买、出售、治疗和换装。 */
export class Inventory {
  private page?: Page
  private selected = 0
  private hero = 0
  private item = 0
  private notice = ''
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

  private result(ok: boolean, msg: string, cue: Cue) {
    this.notice = ok ? msg : '无法完成，检查金币、库存或生命值。'
    sfx(ok ? cue : 'error')
  }

  private entries(g: Game): Entry[] {
    const gear = g.project.gear ?? []
    const shop = g.shop
    const hero = g.party[this.hero]
    if (this.page === 'shop' && shop) {
      const rows: Entry[] = [
        { label: '购买', meta: '补给与装备', accept: () => this.enter('buy') },
        { label: '出售', meta: '回收闲置物品', accept: () => this.enter('sell') },
      ]
      if (shop.heal !== undefined)
        rows.push({
          label: '全队休息',
          meta: shop.heal + ' G',
          accept: () => this.result(g.heal(), '大家都恢复了精神。', 'heal'),
        })
      rows.push({ label: '离开', meta: '', accept: () => this.back(g) })
      return rows
    }
    if ((this.page === 'buy' || this.page === 'sell') && shop) {
      const buy = this.page === 'buy'
      return shop.stock.map((p, i) => {
        const thing = 'item' in p ? g.bag[p.item] : gear[p.gear]
        const count = 'item' in p ? g.bag[p.item].count : g.gear[p.gear]
        return {
          label: thing.name + ' ×' + count,
          meta: (buy ? p.price : Math.floor(p.price / 2)) + ' G',
          accept: () =>
            this.result(buy ? g.buy(i) : g.sell(i), thing.name + (buy ? ' 已购入' : ' 已卖出'), 'buy'),
        }
      })
    }
    if (this.page === 'target')
      return g.party.map((h, i) => ({
        label: h.name,
        meta: h.hp + ' / ' + h.maxHp,
        accept: () => {
          const ok = g.use(this.item, i)
          if (ok) this.enter('bag', this.item)
          this.result(ok, h.name + ' 使用了' + g.bag[this.item].name, 'heal')
        },
      }))
    if (this.page === 'gear') {
      const rows: Entry[] = gear.map((piece, i) => {
        const worn = g.equipped[this.hero][piece.slot] === i
        const bonus =
          piece.slot === 'armor' ? '防 +' + (piece.defense ?? 0) : '攻 +' + (piece.attack ?? 0)
        return {
          label: (worn ? '◆ ' : '') + piece.name,
          meta: worn ? '卸下' : bonus + ' ×' + g.gear[i],
          accept: () =>
            this.result(
              worn ? g.unequip(this.hero, piece.slot) : g.equip(this.hero, i),
              hero.name + (worn ? ' 卸下了' : ' 装备了') + piece.name,
              'equip',
            ),
        }
      })
      return rows
    }
    return g.bag.map((p, i) => ({
      label: p.name + ' ×' + p.count,
      meta: 'HP +' + p.heal,
      accept: () => {
        if (!p.count) {
          this.result(false, '', 'error')
          return
        }
        this.item = i
        this.enter('target')
      },
    }))
  }

  private back(g: Game) {
    if (this.page === 'target') this.enter('bag', this.item)
    else if (this.page === 'sell' || this.page === 'buy') this.enter('shop', this.parent)
    else {
      if (g.shop) g.closeShop()
      this.reset()
      sfx('back')
    }
  }

  private tabs(g: Game, dir: number) {
    const count = g.party.length + 1
    const index = this.page === 'bag' ? 0 : this.hero + 1
    const next = (index + dir + count) % count
    this.hero = Math.max(0, next - 1)
    this.enter(next === 0 ? 'bag' : 'gear')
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
    if (this.page === 'gear' || this.page === 'bag') {
      if (pressed.has('right') || pressed.has('left') || (point && point.y < 103)) {
        this.tabs(g, pressed.has('left') || (point && point.x < 384) ? -1 : 1)
        return true
      }
    }
    const list = this.entries(g)
    if (!list.length) return true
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
    const title =
      this.page === 'shop'
        ? shop?.name
        : this.page === 'gear'
          ? hero.name + ' · 装备'
          : this.page === 'buy'
            ? '购买'
            : this.page === 'sell'
              ? '出售'
              : this.page === 'target'
                ? '使用对象'
                : '道具'
    c.fillStyle = '#040010c9'
    c.fillRect(0, 0, 768, 432)
    frame(c, 54, 36, 660, 360, 'white', '#07050f', 4)
    const tabs = this.page === 'gear' || this.page === 'bag'
    text(c, tabs ? '◀   ' + title + '   ▶' : (title ?? ''), 382, 73, 24, gold)
    text(c, g.gold + ' G', 681, 73, 22, gold, 'right')
    g.party.slice(0, 3).forEach((h, i) => {
      const y = 109 + i * 78
      const color = skin.colors[i] ?? '#eee'
      frame(c, 76, y, 242, 72, this.page === 'gear' && i === this.hero ? color : '#39314f', '#0d0b17')
      skin.drawParty(c, i, 117, y + 67, t, h.hp ? 'idle' : 'ko')
      text(c, h.name, 158, y + 23, 21, color, 'left')
      text(c, h.hp + '/' + h.maxHp, 306, y + 23, 18, 'white', 'right')
      text(c, '攻 ' + h.attack + '   防 ' + (h.defense ?? 0), 158, y + 50, 18, '#c2b9d9', 'left')
    })
    const start = 5 * Math.floor(this.selected / 5)
    const rows = this.entries(g)
    if (!rows.length) text(c, '空', 514, 156, 22)
    rows.slice(start, start + 5).forEach((r, i) => {
      const y = 131 + i * 42
      const active = this.selected === start + i
      if (active) stamp(c, ['#...', '###.', '####', '###.', '#...'], 338, y - 7, 3, '#ff5271')
      text(c, r.label, 362, y, 21, active ? gold : '#fff', 'left', 174)
      text(c, r.meta, 681, y, 18, '#c8d4eb', 'right', 142)
    })
    text(
      c,
      this.notice || (tabs ? '← → 切换队员与背包    Z 确认    X 返回' : '↑ ↓ 选择    Z 确认    X 返回'),
      384,
      367,
      19,
      '#c9c2eb',
    )
  }
}
