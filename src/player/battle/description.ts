/** @file 子菜单说明。使用与对白相同的分词和断行规则，预留独立的返回与分页区域。 */
import { paginate, typeset, type Rect } from '../../engine/index.ts'
import { layers } from '../layers.ts'
import type { Ink } from '../paint.ts'
import { fontFace, label, limit } from '../typography.ts'
import { notePage } from './note-pages.ts'
import type { ListView } from './entries.ts'

/** @brief 已按画布实测宽度断行的说明，页码从 0 起。 */
export interface DescriptionView extends ListView {
  rect: Rect
  hint: string
  lines: readonly string[]
  page: number
  pages: number
  size: number
  lineHeight: number
  warning: boolean
}

const cache = new WeakMap<Ink, { key: string; pages: readonly string[][] }>()

function measure({ c, style }: ListView, hint: string, size: number, rows: number) {
  const key = JSON.stringify([
    typeof document === 'undefined' ? '' : document.fonts?.status,
    style.font,
    size,
    rows,
    hint,
  ])
  const prev = cache.get(c)
  if (prev?.key === key) return prev.pages
  c.save()
  try {
    c.font = fontFace(size, style.font)
    const separated = hint
      .split('\n')
      .map((line) => {
        const parts: string[] = []
        for (const piece of line.split(' · ')) {
          const last = parts.at(-1)
          if (last && c.measureText(last + ' · ' + piece).width <= 245)
            parts[parts.length - 1] += ' · ' + piece
          else parts.push(piece)
        }
        return parts.join('\n')
      })
      .join('\n')
    const pages = paginate(typeset(separated), {
      width: 252,
      rows,
      lineHeight: 1,
      measure: (g) => Math.ceil(c.measureText(g).width),
      balance: true,
    }).map((letters) => {
      const lines = Array<string>(rows).fill('')
      for (const letter of letters) lines[letter.y] += letter.value
      return lines.map((line) => line.trim().replace(/^·\s+|\s+·$/gu, ''))
    })
    cache.set(c, { key, pages })
    return pages
  } finally {
    c.restore()
  }
}

/** @brief 绘制当前条目的说明、所缺 TP、翻页和返回提示，均限制在右栏。 */
export function paintDescription(view: Readonly<DescriptionView>) {
  const {
    c,
    style,
    battle: b,
    button: { opt },
    lines,
    page,
    pages,
    warning,
    size,
    lineHeight,
  } = view
  const color = style.color ?? '#fff9f0'
  const accent = style.price ?? '#ff9b32'
  const error = style.warning ?? '#ff786a'
  c.fillStyle = style.divider ?? '#574068'
  c.fillRect(475, 338, 2, 80)
  for (const [i, line] of lines.entries())
    if (line)
      label(
        c,
        line,
        492,
        336 + Math.floor(lineHeight / 2) + i * lineHeight,
        252,
        size,
        warning ? error : color,
        style.font,
      )
  if (pages > 1) {
    c.fillStyle = style.divider ?? '#574068'
    c.fillRect(492, 397, 247, 2)
    c.fillStyle = accent
    c.fillRect(492 + Math.floor((247 * page) / pages), 397, Math.max(2, Math.floor(247 / pages)), 2)
  }
  const total = Math.ceil(b.options.length / b.pageSize)
  const low = opt.cost && opt.cost > b.combat.availableTP
  const labelLeft =
    total > 1
      ? '◀   ' + (b.page + 1) + ' / ' + total + '   ▶'
      : low
        ? b.combat.availableTP + ' / ' + opt.cost + ' TP'
        : opt.disabled
          ? ''
          : b.i18n.t('ui.ok')
  if (labelLeft) label(c, labelLeft, 492, 410, 147, 16, low && total === 1 ? error : accent, style.font)
  label(c, b.i18n.t('ui.back'), 737, 410, 90, 16, '#ddd3f1', style.font, 'right')
}

/** @internal 锁定或确认失败时先告知原因，说明正文与行内价格互不重复。 */
export function describeEntry(view: ListView, clipped = false) {
  const {
    c,
    style,
    battle: b,
    button: { opt },
    price,
  } = view
  const cost = opt.cost + ' TP'
  const trim = style.prices === 'hidden' || (price && style.prices !== 'both')
  let hint = opt.hint
  if (opt.cost !== undefined && trim) {
    if (hint.startsWith(cost + ' · ')) hint = hint.slice((cost + ' · ').length)
    else if (hint === cost) hint = ''
  }
  const reason = b.message || (opt.disabled ? b.i18n.resolve(opt.lockHint ?? '@error.locked') : '')
  hint = reason || hint
  if (clipped && hint !== opt.text) hint = [opt.text, hint].filter(Boolean).join('\n')
  const size = limit(style.hintSize, 18, 12, 20)
  const lineHeight = limit(style.lineHeight, size + 2, size, 30)
  const rows = Math.max(1, Math.floor(60 / lineHeight))
  const pages = measure(view, hint, size, rows)
  const clock = notePage(c, b, hint, pages.length, style.hintSeconds ?? 2.4)
  const page = style.hintPage === undefined ? clock.page : limit(style.hintPage, 0, 0, pages.length - 1)
  const rect = { x: 474, y: 330, w: 290, h: 98 }
  const panel = {
    ...view,
    rect,
    hint,
    lines: Object.freeze(pages[page]),
    page,
    pages: pages.length,
    size,
    lineHeight,
    warning: !!reason,
  }
  c.save()
  c.beginPath()
  c.rect(rect.x, rect.y, rect.w, rect.h)
  c.clip()
  try {
    layers.description.draw(b.events, panel, () => paintDescription(panel))
  } finally {
    c.restore()
  }
}
