/** @file 敌方气泡布局与绘制。台词携带组件名，主题负责排版与绘制。 */
import { visualEffects, stationary } from './visuals.ts'
import {
  paginate,
  typeset,
  glyphOffset,
  type Glyph,
  type Letter,
  type Encounter,
  type Point,
  type Rect,
  type SpeechFrame,
} from '../engine/index.ts'
import { enemyPlacement, enemySlots, foeAnchor } from './battle/formation.ts'
export { foeAnchor } from './battle/formation.ts'
import { styles } from './styles.ts'
import { layers } from './layers.ts'
import { synchronous } from '../engine/events/diagnostics.ts'
import type { Ink } from './paint.ts'
import { fontFace, limit, type Typeface } from './typography.ts'

/** @brief 逻辑像素。area 可以明确指定整个气泡的可用区域，默认避开队伍和说话者。 */
export interface BubbleStyle extends Typeface {
  area?: Partial<Rect>
  width?: number
  height?: number
  maxWidth?: number
  padding?: number
  rows?: number
  /** @brief 默认按显式换行分段，均衡页内短段。不会把文字移到另一页。 */
  balance?: boolean
  align?: 'left' | 'center' | 'right'
  offset?: Partial<Point>
  tail?: number
  background?: string
  border?: string
  color?: string
  draw?: BubblePainter
}

/** @brief 多种气泡的注册表。按默认值、台词组件名、动态解析结果依次覆盖。 */
export interface BubbleTheme {
  base?: BubbleStyle
  variants?: Readonly<Record<string, BubbleStyle>>
  resolve?: (battle: Encounter, line: SpeechFrame) => BubbleStyle | undefined
}

/** @brief 排版后再绘制，同一行文字全部显现前不改变换行或气泡尺寸。 */
export interface BubbleLayout {
  area: Rect
  body: Rect
  tip: Point
  anchor: Point
  size: number
  lineHeight: number
  padding: number
  ends: readonly number[]
  pages: readonly (readonly Letter[])[]
}

/** @brief 给组件的绘图参数。可复用外框、打印文字或两者，也可以完全替换。 */
export interface BubbleView extends BubbleLayout {
  battle: Encounter
  line: SpeechFrame
  style: BubbleStyle
  page: number
  letters: readonly Letter[]
  drawBody: () => void
  drawText: () => void
  drawDefault: () => void
}

/** @brief 自定义组件通过参数访问画布与实时说话者。 */
export type BubblePainter = (c: Ink, view: BubbleView) => void

interface Typesetting {
  glyphs: readonly Glyph[]
  key: string
  pages: Letter[][]
  ends: number[]
  width: number
  height: number
}
const cache = new WeakMap<Ink, Typesetting>()

/** @brief 字体或 Canvas 的文字度量变化时失效。只清除此画布。 */
export function invalidateBubble(c: Ink) {
  cache.delete(c)
}

function compose(
  c: Ink,
  glyphs: readonly Glyph[],
  width: number,
  rows: number,
  leading: number,
  font: string,
  align: string,
  balance: boolean,
) {
  const key = [width, rows, leading, font, align, balance].join('|')
  const old = cache.get(c)
  if (old?.glyphs === glyphs && old.key === key) return old
  c.save()
  try {
    c.font = font
    const measure = (v: string) => Math.round(c.measureText(v).width)
    const raw = paginate(glyphs, { width, rows, lineHeight: leading, measure, balance })
    // 连续换行可以生成纯空白页。保留行距，跳过无字可读的停顿页。
    const pages = raw.filter((p) => p.length)
    if (!pages.length) pages.push([])
    const ends = pages.map((_, i) => pages[i + 1]?.[0]?.index ?? glyphs.length)
    let longest = 0,
      highest = 0
    const groups = pages.map((page) => {
      const widths = new Map<number, number>()
      for (const g of page) {
        const w = g.x + measure(g.value)
        longest = Math.max(longest, w)
        highest = Math.max(highest, g.y)
        widths.set(g.y, w)
      }
      return widths
    })
    if (align !== 'left')
      pages.forEach((page, i) => {
        for (const g of page)
          g.x += Math.round((longest - groups[i].get(g.y)!) / (align === 'center' ? 2 : 1))
      })
    const result = { glyphs, key, pages, ends, width: longest, height: highest + leading }
    cache.set(c, result)
    return result
  } finally {
    c.restore()
  }
}

function resolveStyle(theme: BubbleTheme | undefined, b: Encounter, line: SpeechFrame) {
  const base = { ...theme?.base, ...(line.bubble && theme?.variants?.[line.bubble]) }
  try {
    const resolved = theme?.resolve?.(b, line)
    synchronous(resolved)
    return styles.bubble.resolve(b.events, { ...base, ...resolved }, { battle: b, line })
  } catch (error) {
    b.events.diagnostics.fault('bubble', 'style', error, line.bubble ?? b.id)
    return styles.bubble.resolve(b.events, base, { battle: b, line })
  }
}

/** @brief 计算气泡及分页。左栏预留队伍可见范围，右端的尖角靠近实际发言者。 */
export function layoutBubble(
  c: Ink,
  line: SpeechFrame,
  anchor: Point & { clearance?: number; dock?: Point & { clearance?: number } },
  party: number,
  foes: number,
  style: BubbleStyle = {},
): BubbleLayout {
  const a = style.area
  const x = limit(a?.x, party > 1 ? 236 : 188, 0, 768 - 64),
    y = limit(a?.y, 12, 0, 432 - 40)
  // 在最终站位分页，途中只平移气泡。否则同一句话会随着尾尖移动反复拆行或跳页。
  const dock = anchor.dock ?? anchor
  const gap = dock.clearance ?? (foes === 1 ? 114 : foes === 2 ? 64 : 46)
  const area = {
    x,
    y,
    w: limit(a?.w, dock.x - gap - x, 64, 768 - x),
    h: limit(a?.h, 234, 40, 432 - y),
  }
  const tail = limit(style.tail, 16, 0, Math.min(64, area.w - 64))
  const width = limit(style.width ?? style.maxWidth, foes === 1 ? 222 : 190, 64, area.w - tail)
  const height = limit(style.height, area.h, 40, area.h)
  const padding = limit(style.padding, 10, 0, Math.floor((Math.min(width, height) - 16) / 2))
  const size = limit(style.size, 18, 8, Math.min(96, width - 2 * padding, height - 2 * padding))
  const lineHeight = limit(style.lineHeight, size + 3, size, height - 2 * padding)
  const rows = limit(style.rows, 4, 1, Math.floor((height - 2 * padding) / lineHeight))
  const block = compose(
    c,
    line.glyphs,
    width - 2 * padding,
    rows,
    lineHeight,
    fontFace(size, style.font),
    style.align ?? 'left',
    style.balance ?? true,
  )
  const w = style.width !== undefined ? width : Math.min(width, Math.max(76, block.width + 2 * padding))
  const h =
    style.height !== undefined ? height : Math.min(height, Math.max(40, block.height + 2 * padding))
  const right =
    a?.w !== undefined || !anchor.dock
      ? x + area.w - tail
      : limit(anchor.x - (anchor.clearance ?? gap) - tail, x + area.w - tail, x + w, 768 - tail)
  const body = {
    x: limit(right - w + (style.offset?.x ?? 0), right - w, x, right - w),
    y: limit(anchor.y - h / 2 - 9 + (style.offset?.y ?? 0), y, y, y + area.h - h),
    w,
    h,
  }
  const tip = {
    x: body.x + w + tail,
    y: limit(anchor.y + 3, body.y + h / 2, body.y + 12, body.y + h - 9),
  }
  return { area, body, tip, anchor, padding, size, lineHeight, pages: block.pages, ends: block.ends }
}

/** @brief 宿主在逻辑步前将页界交给打字机，不在绘制时推进战斗。 */
export function prepareSpeech(c: Ink, b: Encounter, theme?: BubbleTheme) {
  if (b.stage !== 'speech') return
  const line = b.speech
  if (!line) return
  const count = enemySlots(b).length
  const anchor = enemyPlacement(b, line.source)
  b.setSpeechPages(
    layoutBubble(
      c,
      line,
      anchor,
      b.combat.fielded?.length ?? b.combat.party.length,
      count,
      resolveStyle(theme, b, line),
    ).ends,
  )
}

function shell(c: Ink, plan: BubbleLayout, style: BubbleStyle) {
  const { x, y, w, h } = plan.body
  const tail = plan.tip.x - x - w
  for (const n of [3, 0]) {
    c.fillStyle = n ? (style.border ?? '#020107') : (style.background ?? '#fffefa')
    c.fillRect(x - n, y + 6 - n, w + n * 2, h - 12 + n * 2)
    c.fillRect(x + 3 - n, y + 3 - n, w - 6 + n * 2, h - 6 + n * 2)
    c.fillRect(x + 6 - n, y - n, w - 12 + n * 2, h + n * 2)
    for (let dx = 0; dx < tail; dx += 3) {
      const dy = Math.ceil(((tail - dx) * 4) / tail) * 3
      c.fillRect(x + w + dx - 1, plan.tip.y - dy - n, Math.min(3, tail - dx) + n + 1, dy + 2 * n)
    }
  }
}

function print(
  c: Ink,
  plan: BubbleLayout,
  style: BubbleStyle,
  line: SpeechFrame,
  letters: readonly Letter[],
  still = false,
) {
  const { x, y, w, h } = plan.body
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  c.font = fontFace(plan.size, style.font)
  const dy = (h - (letters.at(-1)?.y ?? 0)) / 2
  let inset = plan.padding
  if (style.align && style.align !== 'left') {
    const used = letters.reduce((width, g) => Math.max(width, g.x + c.measureText(g.value).width), 0)
    const origin = letters.reduce((left, g) => Math.min(left, g.x), used)
    inset = style.align === 'center' ? (w - used - origin) / 2 : w - used - plan.padding
  }
  for (const g of letters) {
    if (g.index >= line.shown) break
    const shift = still ? stationary : glyphOffset(g, g.index, line.clock)
    c.fillStyle = g.color === '#fff' ? (style.color ?? '#080610') : g.color
    c.fillText(g.value, Math.round(x + inset + g.x + shift.x), Math.round(y + dy + g.y + shift.y))
  }
  if (line.done && line.page + 1 < line.pages) {
    c.fillStyle = style.color ?? '#080610'
    for (let i = 0; i < 3; i++) c.fillRect(x + w - 15 + i * 2, y + h - 8 + i * 2, 10 - i * 4, 2)
  }
}

/** @brief 渲染发言者的气泡组件，不存在发言者时忽略。 */
export function balloon(c: Ink, b: Encounter, positions: readonly Point[], theme?: BubbleTheme) {
  const line = b.speech
  if (!line) return
  const anchor = positions[line.source]
  if (!anchor) return
  const style = resolveStyle(theme, b, line)
  const plan = layoutBubble(
    c,
    line,
    anchor,
    b.combat?.fielded?.length ?? b.combat?.party.length ?? 1,
    b.combat?.enemies ? enemySlots(b).length : positions.length,
    style,
  )
  const page =
    line.pages === plan.pages.length
      ? line.page
      : Math.max(
          0,
          plan.ends.findIndex((n) => n >= line.shown),
        )
  const letters = plan.pages[page] ?? []
  const drawBody = () => shell(c, plan, style)
  const drawText = () =>
    print(c, plan, style, line, letters, visualEffects(b.events, 'text').reduceMotion)
  const drawDefault = () => {
    drawBody()
    drawText()
  }
  const view = { ...plan, c, battle: b, line, style, page, letters, drawBody, drawText, drawDefault }
  layers.bubble.draw(b.events, view, () => {
    let failed = false
    c.save()
    try {
      if (style.draw) synchronous(style.draw(c, view))
      else drawDefault()
    } catch (error) {
      if (!style.draw) throw error
      b.events.diagnostics.fault('bubble', 'draw', error, line.bubble ?? b.id)
      failed = true
    } finally {
      c.restore()
    }
    if (failed) drawDefault()
  })
}

/** @internal 工作台使用游戏的排版、外框和文本绘制，独立预览不创建或推进战斗。 */
export function bubbleSample(
  c: Ink,
  source: string,
  style: BubbleStyle,
  foes: number,
  page: number,
  speaker = 0,
  party = 3,
) {
  const glyphs = typeset(source)
  const frame: SpeechFrame = {
    source: speaker,
    speaker: '',
    text: source,
    full: source,
    done: true,
    page: 0,
    pages: 1,
    glyphs,
    shown: glyphs.length,
    clock: 0,
    talking: false,
  }
  const layout = layoutBubble(c, frame, foeAnchor(foes, speaker), party, foes, style)
  frame.pages = layout.pages.length
  frame.page = Math.min(frame.pages - 1, Math.max(0, page))
  const { body, tip } = layout
  c.canvas.width = Math.max(270, tip.x - body.x + 22)
  c.canvas.height = Math.max(104, body.h + 22)
  c.save()
  c.translate(
    Math.round((c.canvas.width - (tip.x - body.x)) / 2) - body.x,
    Math.round((c.canvas.height - body.h) / 2) - body.y,
  )
  shell(c, layout, style)
  print(c, layout, style, frame, layout.pages[frame.page])
  c.restore()
  return { page: frame.page, pages: frame.pages, body, size: layout.size }
}
