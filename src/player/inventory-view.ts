/** @file 探索面板的键盘、触屏共用行距与五项分页。 */
import type { Game, Panel, PanelPage, Text } from '../engine/index.ts'
import type { Skin } from './battle.ts'
import { frame, text, stamp, type Ink } from './paint.ts'

export function drawInventory(
  c: Ink,
  g: Game,
  skin: Skin,
  t: number,
  panel: Panel,
  page: PanelPage,
  member: number,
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
  g.party.slice(0, 3).forEach((h, i) => {
    const y = 109 + i * 78
    const color = skin.colors[i] ?? '#eee'
    frame(
      c,
      76,
      y,
      242,
      72,
      (page === 'gear' || page === 'slot') && i === member ? color : '#39314f',
      '#0d0b17',
    )
    skin.drawParty(c, i, 117, y + 67, t, h.hp ? 'idle' : 'ko')
    text(c, tr.resolve(h.name), 158, y + 23, 21, color, 'left', 76)
    text(c, h.hp + '/' + h.maxHp, 306, y + 23, 18, 'white', 'right', 70)
    text(
      c,
      tr.t('bag.stats', { atk: h.attack, def: h.defense ?? 0 }),
      158,
      y + 50,
      18,
      '#c2b9d9',
      'left',
      148,
    )
  })
  const start = 5 * Math.floor(selected / 5)
  const rows = panel.items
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
    text(
      c,
      tr.resolve(r.label),
      362,
      y,
      21,
      active ? gold : r.muted || r.disabled ? '#8f8b9d' : '#fff',
      'left',
      page === 'slot' ? 218 : 174,
    )
    text(
      c,
      tr.resolve(r.meta ?? ''),
      681,
      y,
      18,
      r.muted || r.disabled ? '#8f8b9d' : active ? gold : '#c8d4eb',
      'right',
      page === 'slot' ? 94 : 142,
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
  if (page === 'slot') text(c, tr.resolve(g.project.gear![item].name), 515, 247, 23, gold, 'center', 310)
  const hint = rows[selected]?.hint
  text(
    c,
    tr.resolve(notice) || (hint ? tr.resolve(hint) : tr.t(tabs ? 'bag.tabs' : 'bag.help')),
    384,
    367,
    19,
    '#c9c2eb',
    'center',
    610,
  )
}
