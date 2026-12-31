/** @file 寄存箱的默认双列界面。每行只使用所属矩形内的宽度，不缩小相邻的数量和指针。 */
import type { Rect } from '../../engine/index.ts'
import { heart } from '../arena/heart.ts'
import { frame, stamp, type Ink } from '../paint.ts'
import { label } from '../typography.ts'
import { size, type StorageLayout, type StoragePage } from './layout.ts'
const gold = '#ffed6b',
  teal = '#77f6e2',
  paper = '#fff7ef',
  shadow = '#aaa1be'
function center(c: Ink, r: Rect, s: string, px: number, color: string) {
  label(c, s, r.x + r.w / 2, r.y + r.h / 2, r.w - 6, px, color, undefined, 'center')
}
function box(c: Ink, x: number, y: number) {
  c.fillStyle = gold
  c.fillRect(x, y, 29, 8)
  c.fillRect(x + 2, y + 10, 25, 14)
  c.fillStyle = '#0f0b20'
  c.fillRect(x + 8, y + 11, 13, 7)
  c.fillRect(x + 5, y + 2, 19, 3)
  c.fillStyle = gold
  c.fillRect(x + 11, y + 12, 7, 3)
}
/** @brief 绘制一次寄存界面。重绘不提交交易，布局可独立替换。 */
export function paintStorage(c: Ink, v: StoragePage, layout: StorageLayout) {
  const { x, y, w, h } = layout.box
  const tr = v.game.i18n
  let full = ''
  c.fillStyle = '#020011cc'
  c.fillRect(0, 0, 768, 432)
  frame(c, x, y, w, h, paper, '#060510', 4)
  box(c, x + 24, y + 21)
  label(c, v.title, x + 70, y + 34, w - 250, 25, gold)
  center(c, layout.back, tr.t('ui.back'), 18, shadow)
  for (const i of [0, 1] as const) {
    const { head, rows, previous, next } = layout.tracks[i],
      column = v.columns[i]
    const active = v.current === i
    const { used, capacity } = column.space
    const claim = i && v.claimsOnly
    const name = tr.t(i ? (claim ? 'storage.claims' : 'storage.box') : 'storage.hand')
    const count = claim ? '' : capacity === undefined ? String(used) : used + ' / ' + capacity
    const tint = active ? gold : paper
    c.fillStyle = active ? '#29253a' : '#17131f'
    c.fillRect(head.x, head.y, head.w, head.h)
    label(c, name, head.x + 16, head.y + head.h / 2, head.w - (count ? 133 : 32), 20, tint)
    if (count)
      label(c, count, head.x + head.w - 13, head.y + head.h / 2, 101, 18, tint, undefined, 'right')
    if (!column.rows.length)
      label(
        c,
        tr.t('bag.empty'),
        head.x + head.w / 2,
        head.y + head.h + 45,
        head.w - 22,
        19,
        shadow,
        undefined,
        'center',
      )
    for (const [k, r] of rows.entries()) {
      const n = column.page * size + k,
        entry = column.rows[n]
      if (!entry) continue
      const on = active && column.index === n,
        owed = entry.side === 'pending'
      const cy = r.y + r.h / 2
      if (on) {
        c.fillStyle = '#231828'
        c.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4)
        stamp(c, heart, r.x + 11 + Math.round(1.7 * Math.sin(v.time * 5)), cy - 7, 2, '#ff2243')
      }
      const color = on ? gold : entry.blocked ? shadow : owed ? teal : paper
      const reserve = owed ? 126 : 74
      const fit = label(c, entry.label, r.x + 37, cy, r.w - 37 - reserve, 20, color)
      if (on && fit.value !== entry.label) full = entry.label
      const meta = (owed ? tr.t('storage.due') + '  ' : '') + '×' + entry.count
      label(c, meta, r.x + r.w - 10, cy, reserve - 15, 17, owed ? teal : color, undefined, 'right')
    }
    if (previous && next) {
      center(c, previous, '◀', 18, tint)
      center(c, next, '▶', 18, tint)
      label(
        c,
        column.page + 1 + ' / ' + column.pages,
        head.x + head.w / 2,
        previous.y + previous.h / 2,
        76,
        16,
        tint,
        undefined,
        'center',
      )
    }
  }
  const current = v.columns[v.current],
    row = current.rows[current.index]
  const help = row
    ? tr.t(
        row.side === 'pending'
          ? 'storage.claim'
          : row.side === 'pocket'
            ? 'storage.put'
            : 'storage.take',
      ) + (row.description ? '    ' + row.description : '')
    : tr.t('storage.switch')
  const hbox = layout.hint
  const split = full && hbox.h >= 34
  if (split) center(c, { ...hbox, h: hbox.h / 2 }, full, 16, gold)
  center(
    c,
    split ? { ...hbox, y: hbox.y + hbox.h / 2, h: hbox.h / 2 } : hbox,
    v.notice ? tr.resolve(v.notice) : row?.blocked ? tr.resolve(row.blocked) : help,
    split ? 16 : 18,
    v.notice ? gold : row?.blocked ? '#ffac9e' : '#d7d1ee',
  )
}
