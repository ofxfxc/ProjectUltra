import {
  paginate,
  glyphOffset,
  type Glyph,
  type Encounter,
  type Point,
  type Letter,
} from '../engine/index.ts'
import { text, type Ink } from './paint.ts'

const cache = new WeakMap<Encounter, { glyphs: readonly Glyph[]; rows: Letter[][] }>()

/** @brief 对准当前说话者的气泡。按完整句子排版，逐字显示时不改变断行位置。 */
export function balloon(c: Ink, b: Encounter, positions: Point[]) {
  const line = b.speech
  if (!line) return
  const at = positions[line.source]
  const single = positions.length === 1
  const w = single ? 222 : 190
  const x = at.x - (single ? 136 : 84) - w
  const h = 94
  const y = Math.max(14, Math.min(148, at.y - h / 2 - 12))
  c.save()
  c.font = '18px UltraPixel,monospace'
  let memory = cache.get(b)
  if (!memory || memory.glyphs !== line.glyphs) {
    const rows = paginate(line.glyphs, {
      width: w - 24,
      lineHeight: 20,
      rows: 4,
      measure: (v) => Math.round(c.measureText(v).width),
    })
    cache.set(b, (memory = { glyphs: line.glyphs, rows }))
  }
  for (const n of [3, 0]) {
    c.fillStyle = n ? '#020107' : '#fffefa'
    c.fillRect(x - n, y + 6 - n, w + n * 2, h - 12 + n * 2)
    c.fillRect(x + 6 - n, y - n, w - 12 + n * 2, h + n * 2)
    for (let i = 0; i < 6; i++) c.fillRect(x + w - 1, y + 43 + i * 3 - n, 3 * (7 - i) + n, 3 + 2 * n)
  }
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  c.fillStyle = '#080610'
  const page =
    memory.rows.find((group) => (group.at(-1)?.index ?? -1) >= line.shown - 1) ??
    memory.rows.at(-1) ??
    []
  const shift = (h - (page.at(-1)?.y ?? 0)) / 2
  for (const g of page) {
    if (g.index >= line.shown) break
    const d = glyphOffset(g, g.index, line.clock)
    c.fillStyle = g.color === '#fff' ? '#080610' : g.color
    c.fillText(g.value, Math.round(x + 12 + g.x + d.x), Math.floor(y + shift + g.y + d.y))
  }
  c.restore()
}

/** @brief 公告敌方目标，未预定具体目标时仅显示即将使用的操作。 */
export function tell(c: Ink, b: Encounter) {
  const line = b.speech
  if (!line) return
  const intent = b.intents.find((i) => i.source === line.source)
  const target = intent?.target
  const tr = b.i18n
  const whom =
    target === 'all'
      ? tr.t('hint.all')
      : target !== undefined
        ? tr.resolve(b.combat.party[target].name)
        : ''
  text(c, line.speaker + (whom ? '  ▶  ' + whom : ''), 384, 358, 23, '#ffe55b')
  text(c, line.done ? tr.t('ui.next') : tr.t('ui.skip'), 384, 402, 18)
}
