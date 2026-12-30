/** @file 地图菜单的队员卡与翻页。当前成员来自面板条目的关联，不假设列表顺序等于队伍下标。 */
import { memberInk } from './battle/colors.ts'
import type { Game, PanelPage } from '../engine/index.ts'
import type { Skin } from './battle.ts'
import { frame, text, type Ink } from './paint.ts'
import { layers } from './layers.ts'
import { styles } from './styles.ts'

/** @brief 队员卡的位置及文字。缩放、换色和点击区域共用同一份数据。 */
export interface InventoryCardStyle {
  x: number
  y: number
  w: number
  h: number
  color: string
  name: string
}

/** @brief 单张卡的当前页面、队友下标和高亮状态。first 是当前页第一名成员。 */
export interface InventoryCardContext {
  game: Game
  page: PanelPage
  index: number
  first: number
  focused: boolean
}

/** @brief 可交给自定义画笔的队员卡。 */
export interface InventoryCard extends InventoryCardContext {
  style: InventoryCardStyle
}

/** @brief 指针和绘制都调用这里。装备与道具目标自动翻到关联队友所在的页。 */
export function inventoryCards(game: Game, page: PanelPage, focus = -1, browse = 0): InventoryCard[] {
  const large = game.party.length > 3
  const index = game.party[focus] ? focus : game.party[browse] ? browse : 0
  const first = Math.floor(index / 3) * 3
  return game.party.slice(first, first + 3).map((member, i) => {
    const ctx = { game, page, first, index: first + i, focused: first + i === focus }
    const base: InventoryCardStyle = {
      x: 76,
      y: large ? 103 + i * 71 : 109 + i * 78,
      w: 242,
      h: large ? 67 : 72,
      color: '',
      name: game.i18n.resolve(member.name),
    }
    const style = styles.bagCard.resolve(game.events, base, ctx)
    return { ...ctx, style }
  })
}

/** @brief 默认队员面板，可从自定义画笔单独调用。 */
export function paintInventoryCard(c: Ink, card: InventoryCard, skin: Skin, t: number) {
  const { game: g, index, focused, style } = card
  const hero = g.party[index]
  const color = style.color || memberInk(skin, index) || '#eee'
  const { x, y, w, h } = style
  c.save()
  try {
    c.translate(x, y)
    c.scale(w / 242, h / 72)
    frame(c, 0, 0, 242, 72, focused ? color : '#39314f', '#0d0b17')
    c.save()
    try {
      c.beginPath()
      c.rect(3, 3, 77, 66)
      c.clip()
      const pose = hero.hp ? 'idle' : 'ko'
      layers.sprite.draw(
        g.events,
        { c, game: g, time: t, place: 'bag', index, x: 41, y: 67, pose },
        () => skin.drawParty(c, index, 41, 67, t, pose),
      )
    } finally {
      c.restore()
    }
    text(c, style.name, 82, 23, 21, color, 'left', 76)
    text(c, hero.hp + '/' + hero.maxHp, 230, 23, 18, 'white', 'right', 70)
    text(
      c,
      g.i18n.t('bag.stats', { atk: hero.attack, def: hero.defense ?? 0 }),
      82,
      50,
      18,
      '#c2b9d9',
      'left',
      148,
    )
  } finally {
    c.restore()
  }
}

/** @brief 独立装饰、隐藏或替换一张地图队员卡。 */
export type InventoryCardView = InventoryCard & { c: Ink; skin: Skin; time: number }

export function drawCards(c: Ink, game: Game, cards: InventoryCard[], skin: Skin, time: number) {
  for (const card of cards) {
    layers.bagCard.draw(game.events, { ...card, c, skin, time }, () =>
      paintInventoryCard(c, card, skin, time),
    )
  }
  if (game.party.length > 3 && cards.length) {
    const { first, page } = cards[0]
    const range = game.i18n.t('bag.members', {
      first: first + 1,
      last: first + cards.length,
      total: game.party.length,
    })
    text(c, page === 'slot' ? range : '◀  ' + range + '  ▶', 197, 333, 17, '#ffe166', 'center', 238)
  }
}
