/** @file 物资试用场。复用游戏的定价、换装和寄存逻辑，试用消耗不写入创作者进度。 */
import { Game, I18n, topActivity, type Point, type GameEvents } from '../../../engine/index.ts'
import { playerMessages, drawActivity, storageBox } from '../../../player/index.ts'
import { Inventory } from '../../../player/inventory.ts'
import { createTheme } from '../../../kit/index.ts'
import type { Draft, Locale } from '../../project/draft.ts'
import { messages } from '../../../../starter/src/messages.ts'
import { compileCrew, crewLines } from '../../project/crew/cast.ts'
import { costumes } from '../../project/costumes.ts'
import type { Supplies, ShopId, ProductId } from '../../project/supplies/model.ts'
import { counterPlugin } from '../../project/supplies/front.ts'
import { compileSupplies, productReward, supplyLines } from '../../project/supplies/cast.ts'

export type Desk = 'bag' | 'gear' | 'storage' | ShopId
const empty = new Set<string>()
const skin = createTheme({})
/** @brief 用一个临时队伍往返商店、换装与寄存。重建和关闭窗口时显式释放。 */
export class SupplyTrial {
  readonly game: Game
  readonly menu = new Inventory()
  desk: Desk = 'bag'
  private moves = 0
  get count() {
    return this.moves
  }
  last?: GameEvents['campaign:after']['action']
  constructor(d: Draft, book: Supplies, locale: Locale) {
    // 每次改字只重编队伍与目录。地图、波次和剧情插件都不会进入试用游戏。
    const locales = {
      [locale]: {
        ...messages[locale],
        ...d.lines[locale],
        ...crewLines(d, locale),
        ...supplyLines(book, locale),
      },
    }
    const stores = counterPlugin(book, d.art)
    const areas = book.shops.map(({ id }, i) => ({
      id,
      name: id,
      x: 140 + 20 * i,
      y: 175,
      lines: [{ text: id, shop: id }],
      passable: true,
    }))
    this.game = new Game(
      {
        id: d.id,
        locale,
        locales,
        heroes: compileCrew(d),
        ...compileSupplies(book),
        rooms: [{ id: 'counter', spawn: { x: 100, y: 175 }, npcs: areas }],
        encounters: {},
        plugins: [...(d.art ? [costumes(d.art)] : []), ...(stores ? [stores] : [])],
      },
      undefined,
      new I18n(locale, playerMessages, locales),
    )
    this.game.scope.on('campaign:after', ({ data: { action } }) => {
      this.last = action
      this.moves++
    })
    this.open('bag')
  }
  open(to: Desk) {
    const g = this.game
    topActivity(g.events)?.cancel()
    if (g.shop) g.closeShop()
    this.menu.reset()
    this.desk = to
    if (to === 'storage') {
      storageBox(g, { id: 'trial', sound: false })
      return
    }
    if (to === 'bag' || to === 'gear') {
      this.menu.handle(g, new Set(['menu']))
      if (to === 'gear') this.menu.handle(g, new Set(['right']))
    } else {
      g.world.interact(to)
      g.step(1 / 60, empty, new Set(['ok']))
      if (!topActivity(g.events)) this.menu.handle(g, empty)
    }
  }
  /** @brief 试发奖励，满载时示范可补领的结算。 */
  receive(id: ProductId, n = 1) {
    return this.game.award(productReward(this.game, id, n), { defer: true })
  }
  send(key: string, point?: Point) {
    const g = this.game,
      input = new Set([key])
    if (topActivity(g.events)) g.step(1 / 60, empty, input, point)
    else this.menu.handle(g, input, point)
    if (!this.menu.active && !topActivity(g.events)) this.open('bag')
  }
  draw(c: CanvasRenderingContext2D) {
    c.save()
    try {
      c.fillStyle = '#18162a'
      c.fillRect(0, 0, 768, 432)
      this.menu.draw(c, this.game, skin, 0)
      drawActivity(c, this.game.events)
    } finally {
      c.restore()
    }
  }
  dispose() {
    this.game.dispose()
  }
}
