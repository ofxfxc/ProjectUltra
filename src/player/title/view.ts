/** @file 标题、菜单行、选档摘要与页脚。绘制不读取本地存储，不改变游戏逻辑。 */
import { paintFaceButtons } from '../controls/plate.ts'
import { faceLabels } from '../controls/legend.ts'
import { styles as faceStyles } from '../controls/settings.ts'
import { heart } from '../arena/heart.ts'
import { layers } from '../layers.ts'
import { stamp, glint, type Ink } from '../paint.ts'
import { label, limit } from '../typography.ts'
import { titlePages } from './pages.ts'
import { fileName } from './menu.ts'
import { titleSky } from './sky.ts'
import type { TitleView, TitleRowView } from './layout.ts'

const gold = '#ffdf78'
const chalk = '#fff6de'
const muted = '#b6adc9'
const shade = '#090716'

function veil(c: Ink, side?: string) {
  if (side === 'center') {
    c.fillStyle = '#070613da'
  } else {
    const left = side !== 'right'
    const g = c.createLinearGradient(left ? 0 : 768, 0, left ? 768 : 0, 0)
    g.addColorStop(0, '#05040efd')
    g.addColorStop(0.35, '#070513ee')
    g.addColorStop(0.61, '#07051377')
    g.addColorStop(0.78, '#06041300')
    c.fillStyle = g
  }
  c.fillRect(0, 0, 768, 432)
}
function heading(v: TitleView) {
  const { game, c, panel, layout, time } = v
  const { title: r, style: s, subtitle: b } = layout
  const accent = s.accent ?? gold,
    color = s.color ?? chalk
  const center = s.side === 'center'
  const heading = game.i18n.resolve(panel.title)
  const put = (color: string, dy = 0) =>
    label(
      c,
      heading,
      center ? r.x + r.w / 2 : r.x,
      r.y + r.h / 2 + dy,
      r.w,
      limit(s.headingSize, 44, 14, 58),
      color,
      s.font,
      center ? 'center' : 'left',
    )
  put(shade, 4)
  put(accent, 2)
  put(color)
  const intro = panel.page === titlePages.start || panel.page === titlePages.menu
  const line = intro
    ? v.subtitle?.trim()
    : panel.page === titlePages.load
      ? game.i18n.t('title.choose') + (v.group ? '   ' + (v.group.page + 1) + '/' + v.group.pages : '')
      : ''
  if (line)
    label(
      c,
      line,
      center ? b.x + b.w / 2 : b.x + 2,
      b.y + b.h / 2,
      b.w - 8,
      18,
      accent,
      s.font,
      center ? 'center' : 'left',
    )
  else {
    c.fillStyle = '#70516a'
    c.fillRect(b.x, b.y + 12, b.w, 2)
    glint(c, center ? b.x + b.w / 2 : b.x + 22, b.y + 13, 6 + 2 * Math.sin(time * 3), accent)
  }
}

function line(v: TitleRowView) {
  const {
    c,
    row,
    active,
    game,
    entry,
    time,
    layout: { style: s },
  } = v
  const { x, y, w, h } = row.box,
    ty = y + h / 2
  const tr = game.i18n
  const accent = s.accent ?? gold
  const color = entry.disabled ? '#938aa5' : active ? accent : entry.muted ? muted : (s.color ?? chalk)
  const show = entry.meta !== undefined
  const adjust = !!row.minus && !!row.plus
  const split = adjust ? x + w - row.minus!.x + 4 : show ? Math.min(w * 0.56, 264) : 0
  const meta = show ? tr.resolve(entry.meta!) : ''
  const size = limit(s.size, 23, 12, 31)
  if (active) {
    c.fillStyle = '#67539136'
    c.fillRect(x, y + 2, w, h - 4)
    stamp(
      c,
      heart,
      x + 10 + Math.round(Math.sin(time * 5) * 2),
      ty - 8,
      2,
      entry.disabled ? muted : (s.cursor ?? '#ff2853'),
    )
  }
  label(c, tr.resolve(entry.label), x + 46, ty, w - split - 56, size, color, s.font)
  if (show || adjust) {
    if (adjust) {
      for (const [rect, char] of [
        [row.minus!, '‹'],
        [row.plus!, '›'],
      ] as const)
        label(
          c,
          char,
          rect.x + rect.w / 2,
          rect.y + rect.h / 2,
          rect.w - 2,
          28,
          active ? accent : muted,
          s.font,
          'center',
        )
      const left = row.minus!.x + row.minus!.w
      const space = row.plus!.x - left
      const center = left + space / 2
      const diagram =
        v.panel.page === titlePages.controls &&
        entry.key === 'faces' &&
        space >= 66 &&
        h >= 42 &&
        faceStyles.find((style) => faceLabels(style) === meta)
      if (diagram) paintFaceButtons(c, center, ty, diagram, color, s.font)
      else label(c, meta, center, ty, Math.max(0, space - 2), 19, color, s.font, 'center')
    } else label(c, meta, x + w - 12, ty, split - 12, 19, color, s.font, 'right')
  }
}

function help(v: TitleView) {
  const { c, game, layout, panel, file } = v
  const tr = game.i18n
  const { back, previous, next, style: s, hint: r } = layout
  const entry = panel.items[panel.index]
  const active = s.accent ?? gold
  const message = panel.notice ?? entry?.hint
  let hint = message === undefined ? undefined : tr.resolve(message)
  if (hint === undefined && panel.page === titlePages.options) hint = tr.t('title.adjust')
  if (hint === undefined && file) {
    if (file.state === 'ready') {
      const values = file.hp.join(' / ')
      hint = [
        panel.page === titlePages.load ? '' : fileName(game, file),
        tr.t('title.HP') + ' ' + values,
        file.gold + ' G',
      ]
        .filter(Boolean)
        .join('   ')
    } else hint = file.state === 'empty' ? tr.t('title.noFile') : fileName(game, file)
  }
  if (hint === undefined && v.version && panel.page === titlePages.start) hint = 'v' + v.version
  if (hint !== undefined)
    label(
      c,
      hint,
      r.x + (back ? r.w / 2 : 0),
      r.y + r.h / 2,
      r.w,
      17,
      panel.notice ? active : muted,
      s.font,
      back ? 'center' : 'left',
    )
  if (back)
    label(
      c,
      tr.t(v.listening ? 'controls.cancel' : 'ui.back'),
      back.x + back.w / 2,
      back.y + back.h / 2,
      back.w,
      18,
      muted,
      s.font,
      'center',
    )
  if (previous && next) {
    const ty = previous.y + previous.h / 2
    label(c, '‹', previous.x + previous.w / 2, ty, previous.w, 30, active, s.font, 'center')
    label(
      c,
      v.page + 1 + '/' + v.pages,
      (previous.x + previous.w + next.x) / 2,
      ty,
      next.x - previous.x - previous.w,
      16,
      s.color ?? chalk,
      s.font,
      'center',
    )
    label(c, '›', next.x + next.w / 2, next.y + next.h / 2, next.w, 30, active, s.font, 'center')
  }
}

/** @brief 全屏、底图和每一行独立经过可替换的绘图层，文字严格按矩形度量。 */
export function paintTitle(v: TitleView, art: (view: TitleView) => void = titleSky) {
  const { c, game, panel, layout } = v
  layers.title.draw(game.events, v, () => {
    c.fillStyle = shade
    c.fillRect(0, 0, 768, 432)
    c.save()
    try {
      layers.titleArt.draw(game.events, v, () => art(v))
    } finally {
      c.restore()
    }
    veil(c, layout.style.side)
    heading(v)
    for (const row of layout.rows) {
      const entry = panel.items[row.index]
      if (!entry || row.key !== entry.key) continue
      const view = { ...v, row, entry, active: panel.index === row.index }
      layers.titleRow.draw(game.events, view, () => line(view))
    }
    help(v)
  })
}
