/** @file 探索面板的键盘、触屏共用行距与五项分页。 */
import type { Game, Panel, PanelPage, Text } from '../engine/index.ts'
import { label, fitLabel } from './typography.ts'
import { drawCards, type InventoryCard } from './inventory-cards.ts'
import type { Skin } from './battle.ts'
import { frame, text, stamp, type Ink } from './paint.ts'

export function drawInventory(
  c: Ink,
  g: Game,
  skin: Skin,
  t: number,
  panel: Panel,
  page: PanelPage,
  cards: InventoryCard[],
  item: number,
  selected: number,
  notice: Text,
) {
  const gold = '#ffe166'
  const tr = g.i18n
  const title = tr.resolve(panel.title)
  c.fillStyle = '#040010c9'
  c.fillRect(0, 0, 768, 432)
  frame(c, 54, 36, 660, 360, 'white', '#000', 4)
  const tabs = page === 'gear' || page === 'bag' || page === 'recruits'
  text(c, tabs ? '◀   ' + title + '   ▶' : (title ?? ''), 332, 73, 24, gold, 'center', 458)
  text(c, g.gold + ' G', 681, 73, 22, gold, 'right', 106)
  drawCards(c, g, cards, skin, t)
  const start = 5 * Math.floor(selected / 5)
  const rows = panel.items
  let full = ''
  if (!rows.length) text(c, tr.t('bag.empty'), 514, 156, 22)
  rows.slice(start, start + 5).forEach((r, i) => {
    const y = 131 + i * 42
    const active = selected === start + i
    if (active)
      stamp(
        c,
        ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
        336,
        y - 6,
        2,
        '#ff263e',
      )
    const name = tr.resolve(r.label),
      meta = tr.resolve(r.meta ?? '')
    const accent = active ? gold : r.muted || r.disabled ? '#8f8b9d' : '#fff'
    const muted = r.muted || r.disabled ? '#8f8b9d' : active ? gold : '#c8d4eb'
    const count = r.quantity === undefined ? '' : '×' + r.quantity
    const details = count
      ? Math.max(71, Math.ceil(fitLabel(c, meta, 110, 18).width))
      : page === 'slot'
        ? 94
        : 142
    const end = 681 - details - 10
    const suffix = count ? Math.max(35, Math.ceil(fitLabel(c, count, 133, 18).width) + 7) : 0
    const shown = label(c, name, 362, y, end - 362 - suffix, 21, accent)
    if (active && shown.value !== name) full = name
    if (count) label(c, count, end, y, suffix - 7, 18, accent, undefined, 'right')
    label(c, meta, 681, y, details, 18, muted, undefined, 'right')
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
  if (page === 'slot') text(c, tr.resolve(g.project.gear![item].name), 515, 247, 23, gold, 'center', 310)
  const hint = rows[selected]?.hint
  if (full) text(c, full, 384, 355, 16, gold, 'center', 610)
  text(
    c,
    tr.resolve(notice) || (hint ? tr.resolve(hint) : tr.t(tabs ? 'bag.tabs' : 'bag.help')),
    384,
    full ? 377 : 367,
    full ? 16 : 19,
    '#c9c2eb',
    'center',
    610,
  )
}
