import { paginate, typeset, type Encounter, type Point, type Letter } from '../engine/index.ts'
import { text, type Ink } from './paint.ts'

const cache = new WeakMap<Encounter, { full: string; rows: Letter[][] }>()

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
  if (!memory || memory.full !== line.full) {
    const rows = paginate(typeset(line.full), {
      width: w - 24,
      lineHeight: 20,
      rows: 4,
      measure: (v) => Math.round(c.measureText(v).width),
    })
    cache.set(b, (memory = { full: line.full, rows }))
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
  let visible = line.text.length
  for (const page of memory.rows) {
    const n = page.reduce((sum, g) => sum + g.value.length, 0)
    if (visible > n) {
      visible -= n
      continue
    }
    const shift = (h - (page.at(-1)?.y ?? 0)) / 2
    for (const g of page) {
      visible -= g.value.length
      if (visible < 0) break
      c.fillText(g.value, x + 12 + g.x, Math.floor(y + shift + g.y))
    }
    break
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
