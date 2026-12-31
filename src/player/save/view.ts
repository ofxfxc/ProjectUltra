/** @file 内置的存档点界面。只消费文字、摘要与矩形，不读取存储。 */
import { heart } from '../arena/heart.ts'
import { glint, frame, stamp, type Ink } from '../paint.ts'
import { label } from '../typography.ts'
import type { SaveLayout, SavePage } from './layout.ts'

/** @brief 绘制默认的地点、队伍体力、可见存档和覆盖提示。 */
export function paintSavePoint(c: Ink, view: SavePage, layout: SaveLayout) {
  const { game, files, selected, state, time } = view
  const tr = game.i18n
  const { x, y, w, h } = layout.box
  const accent = '#fff168'
  c.fillStyle = '#0200149c'
  c.fillRect(0, 0, 768, 432)
  frame(c, x, y, w, h, '#fff', '#030208', 4)
  glint(c, x + 39, y + 35, 12 + 2 * Math.cos(4 * time), accent)
  label(c, view.title, x + 70, y + 36, w - 276, 24, '#fff')
  if (view.pages > 1) {
    label(c, view.page + 1 + '/' + view.pages, x + w - 139, y + 35, 70, 18, '#fff', undefined, 'right')
    for (const [r, s] of [
      [layout.previous, '◀'],
      [layout.next, '▶'],
    ] as const)
      if (r) label(c, s, r.x + r.w / 2, r.y + r.h / 2, r.w, 18, accent, undefined, 'center')
  } else {
    const hp = game.party.reduce((n, h) => n + h.hp, 0)
    const max = game.party.reduce((n, h) => n + (h.maxHp ?? h.hp), 0)
    label(
      c,
      'HP  ' + hp + ' / ' + max,
      x + w - 28,
      y + 36,
      168,
      18,
      hp === max ? accent : '#fff',
      undefined,
      'right',
    )
  }
  c.fillStyle = '#736f86'
  for (const row of [y + 66, y + h - (layout.storage ? 116 : 68)]) c.fillRect(x + 24, row, w - 48, 2)
  if (!files.length)
    label(
      c,
      tr.t('point.unavailable'),
      x + w / 2,
      y + h / 2 - (layout.storage ? 24 : 0),
      w - 60,
      20,
      '#f49292',
      undefined,
      'center',
    )
  for (const [i, f] of files.entries()) {
    const r = layout.rows[i]
    const active = f.slot === selected
    const color = active ? accent : '#efedf8'
    const yy = r.y + r.h / 2
    if (active) {
      c.fillStyle = state === 'confirm' ? '#391420' : '#211b2b'
      c.fillRect(r.x + 6, r.y + 3, r.w - 12, r.h - 6)
      stamp(c, heart, r.x + 20 + Math.round(Math.sin(time * 5) * 2), yy - 8, 2, '#ff1942')
    }
    label(c, String(f.slot + 1).padStart(2, '0'), r.x + 56, yy, 44, 20, color)
    const line = f.state === 'ready' ? view.location(f.room) : tr.t('point.' + f.state)
    const ink = active ? color : f.state === 'ready' ? color : '#a09bb1'
    label(c, line, r.x + 114, yy, r.w - (f.state === 'ready' ? 242 : 136), 20, ink)
    if (f.state === 'ready')
      label(c, f.gold + ' G', r.x + r.w - 22, yy, 105, 18, ink, undefined, 'right')
  }
  if (layout.storage) {
    const { x, y, w, h } = layout.storage
    const enabled = state !== 'confirm' && state !== 'saved'
    frame(c, x, y, w, h, enabled ? '#72e5db' : '#343045', '#111022', 2)
    label(
      c,
      tr.t('storage.access'),
      x + w / 2,
      y + h / 2,
      w - 20,
      19,
      enabled ? '#92fbf3' : '#736c85',
      undefined,
      'center',
    )
  }
  const ok = state === 'saved',
    help = ok ? tr.t('point.done') : tr.t('ui.back')
  const msg = !files.length
    ? tr.t('point.choose')
    : tr.t('point.' + state, { slot: String(selected + 1).padStart(2, '0') })
  label(
    c,
    msg,
    x + 28,
    y + h - 34,
    w - 175,
    18,
    ok || state === 'confirm' ? accent : state === 'choose' ? '#fff' : '#ff96a7',
  )
  const r = layout.back
  label(c, help, r.x + r.w / 2, r.y + r.h / 2, r.w, 16, '#c1bace', undefined, 'center')
}
