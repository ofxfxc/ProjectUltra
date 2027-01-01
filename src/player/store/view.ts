/** @file 默认商店绘制。自定义场景在独立裁剪范围内，店主肖像不会与选单或确认键争用位置。 */
import { visualEffects, stationary } from '../visuals.ts'
import { glyphOffset, type Rect } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { stamp, frame, type Ink } from '../paint.ts'
import { fontFace, label } from '../typography.ts'
import { heart } from '../arena/heart.ts'
import type { StorefrontOptions, StoreView } from './model.ts'
import { bodySize } from './speech.ts'
import { nightCounter } from './counter.ts'

const yellow = '#ffe363',
  pale = '#fff4ee',
  aqua = '#73f4e1',
  soft = '#b8adca',
  muted = '#9f92ac',
  black = '#07040e'
function cover(c: Ink, r: Rect, fill: string) {
  c.fillStyle = fill
  c.fillRect(r.x, r.y, r.w, r.h)
}
function wrap(c: Ink, r: Rect) {
  c.beginPath()
  c.rect(r.x, r.y, r.w, r.h)
  c.clip()
}

/** @brief 画一次完整店面，不执行选项脚本和结算。 */
export function paintStore(c: Ink, v: StoreView, o: StorefrontOptions = {}) {
  const tr = v.game.i18n,
    l = v.layout,
    a = l.list,
    b = l.info,
    t = l.body
  const print = (
    s: string,
    x: number,
    y: number,
    w: number,
    px = 20,
    color = pale,
    align: CanvasTextAlign = 'left',
  ) => label(c, s, x, y, w, px, color, o.font, align)
  const center = (r: Rect, s: string, color = pale, px = 20) =>
    print(s, r.x + r.w / 2, r.y + r.h / 2, r.w - 12, px, color, 'center')
  cover(c, { x: 0, y: 0, w: 768, h: 432 }, '#110a18')
  c.save()
  try {
    wrap(c, l.scene)
    synchronous((o.scene ?? nightCounter)(c, v))
  } finally {
    c.restore()
  }
  cover(c, l.back, '#0b0516e8')
  center(l.back, tr.t('ui.back'), pale, 18)
  for (const panel of [a, b]) frame(c, panel.x, panel.y, panel.w, panel.h, pale, black, 4)
  const paged = v.rows.length > l.rows.length
  print(v.title, a.x + 20, a.y + 26, a.w - (paged ? 145 : 42), 22, aqua)
  if (paged) {
    center(l.previous, '◀', soft)
    center(l.next, '▶', soft)
    print(
      v.first / l.rows.length + 1 + '/' + Math.ceil(v.rows.length / l.rows.length),
      l.previous.x + l.previous.w,
      a.y + 26,
      39,
      15,
      soft,
      'center',
    )
  }
  for (const [offset, r] of l.rows.entries()) {
    const i = v.first + offset,
      row = v.rows[i]
    if (!row) continue
    const on = i === v.index
    if (on) {
      cover(c, r, '#251730')
      stamp(
        c,
        heart,
        r.x + 9,
        r.y + Math.round(r.h / 2) - 8,
        2,
        v.mode === 'list' ? '#ff3448' : '#a96384',
      )
    }
    const color = on ? yellow : row.blocked ? muted : pale
    const meta = row.meta ? tr.resolve(row.meta) : ''
    c.font = fontFace(18, o.font)
    const mw = meta ? Math.min(r.w * 0.46, Math.ceil(c.measureText(meta).width) + 10) : 0
    print(tr.resolve(row.label), r.x + 37, r.y + r.h / 2, r.w - 47 - mw, 22, color)
    if (meta)
      print(
        meta,
        r.x + r.w - 9,
        r.y + r.h / 2,
        mw - 5,
        18,
        on ? yellow : row.blocked ? muted : aqua,
        'right',
      )
  }
  const price = v.game.gold + ' G'
  c.font = fontFace(20, o.font)
  const money = Math.min(b.w * 0.6, Math.ceil(c.measureText(price).width) + 6)
  const title =
    v.mode === 'talk'
      ? tr.resolve(v.game.shop!.name)
      : v.selection && v.page !== 'home'
        ? tr.resolve(v.rows[v.index].label)
        : tr.resolve(v.game.shop!.name)
  print(title, b.x + 22, b.y + 28, b.w - money - 60, 21, yellow)
  print(price, b.x + b.w - 20, b.y + 28, money, 20, aqua, 'right')
  cover(c, { x: b.x + 20, y: b.y + 45, w: b.w - 40, h: 2 }, '#5e415f')
  const size = bodySize(o)
  c.save()
  wrap(c, { x: t.x - 7, y: t.y - 4, w: t.w + 14, h: t.h + 10 })
  c.font = fontFace(size, o.font)
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  const still = visualEffects(v.game.events, 'text').reduceMotion
  for (let i = 0; i < v.shown; i++) {
    const g = v.letters[i],
      d = still ? stationary : glyphOffset(g, g.index, v.time)
    c.fillStyle = g.color
    c.fillText(g.value, Math.round(t.x + g.x + d.x), Math.round(t.y + g.y + size * 0.6 + d.y))
  }
  c.restore()
  if (v.mode === 'confirm' && v.complete && v.part === v.parts - 1) {
    for (const [r, key, on] of [
      [l.yes, 'store.yes', v.yes],
      [l.no, 'store.no', !v.yes],
    ] as const) {
      cover(c, r, on ? '#321f39' : '#180f21')
      if (on) stamp(c, heart, r.x + 12, r.y + r.h / 2 - 8, 2, '#ff3448')
      center({ ...r, x: r.x + 24, w: r.w - 24 }, tr.t(key), on ? yellow : pale)
    }
    return
  }
  const more = v.parts > 1 || v.mode !== 'list'
  const reason =
    v.notice ??
    (v.mode === 'list' && v.rows[v.index]?.blocked ? tr.resolve(v.rows[v.index].blocked!) : undefined)
  if (reason)
    print(
      reason,
      b.x + 20,
      b.y + b.h - 34,
      (more ? l.more.x - b.x : b.w - 12) - 30,
      18,
      v.notice ? aqua : '#ffad96',
    )
  else if (more && v.parts > 1)
    print(v.part + 1 + ' / ' + v.parts, b.x + 22, b.y + b.h - 34, 98, 18, soft)
  else if (!more) print(tr.t('ui.ok'), b.x + 22, b.y + b.h - 34, 154, 18, soft)
  if (more) {
    const menu = v.mode === 'list'
    center(
      l.more,
      menu ? tr.resolve('{bind:key.menu=C}   ') + tr.t('store.more') : tr.t('ui.next'),
      yellow,
      18,
    )
  }
}
