/** @file 开场菜单绘制、方向导航和指针命中的共同逻辑坐标。 */
import type { CheckpointInfo, Game, PanelEntry, PanelView, Point, Rect } from '../../engine/index.ts'
import type { Ink } from '../paint.ts'
import { titlePages, type TitleActions } from './pages.ts'

/** @brief 首页菜单支持的水平锚点。子页默认居中。 */
export const titleSides = ['left', 'center', 'right'] as const
/** @brief 可由作者提供单页配色、字体和对齐方向。复杂布局可按页面重新排列每个矩形。 */
export interface TitleStyle {
  side?: (typeof titleSides)[number]
  accent?: string
  cursor?: string
  color?: string
  font?: string
  headingSize?: number
  size?: number
}
/** @brief 每次采样的游戏、选项、档位摘要和活动局部时钟。 */
export interface TitleContext {
  game: Game
  mode: TitleActions['mode']
  panel: PanelView
  depth: number
  /** @brief 设置页正在等待物理按键。返回按钮用于取消本次采集。 */
  listening?: boolean
  time: number
  page: number
  pages: number
  /** @brief 一组存档含多屏扩展命令时，另列该组在所有存档中的位置。 */
  group?: { page: number; pages: number }
  file?: CheckpointInfo
  subtitle?: string
  version?: string
}
/** @brief 可见行的键、绝对下标和点击矩形。调整按钮占用行内空间。 */
export interface TitleRow {
  key: string
  index: number
  box: Rect
  minus?: Rect
  plus?: Rect
}
/** @brief 所有矩形使用 768 × 432 坐标。字号下限和可用宽度另由文字排版器处理。 */
export interface TitleLayout {
  style: TitleStyle
  title: Rect
  subtitle: Rect
  rows: TitleRow[]
  hint: Rect
  back?: Rect
  previous?: Rect
  next?: Rect
}
/** @brief 完整标题页的绘制上下文，包含当前可交互布局。 */
export interface TitleView extends TitleContext {
  c: Ink
  layout: TitleLayout
}
/** @brief 单行渲染层使用的命令、焦点和命中矩形。 */
export interface TitleRowView extends TitleView {
  row: TitleRow
  entry: PanelEntry
  active: boolean
}

/** @brief 默认每屏命令行数。文件页可为迁移命令预留最后一行。 */
export const titleRows = 4

/** @brief 带触屏选项的两页使用五行，导航、绘制和点按共用容量。 */
export function titleCapacity(panel: PanelView) {
  return (panel.page === titlePages.controls || panel.page === titlePages.options) &&
    panel.items.some((e) => e.key === 'touch')
    ? 5
    : titleRows
}

/** @brief 计算当前可见行及其触摸区域。长插件列表按光标自动分页。 */
export function titleLayout(ctx: TitleContext, style: TitleStyle = {}): TitleLayout {
  const { panel, mode, depth, pages } = ctx
  const root = panel.page === titlePages.start || panel.page === titlePages.menu
  const center = !root || style.side === 'center'
  const width = center ? 490 : 354
  const x = center ? (768 - width) / 2 : style.side === 'right' ? 768 - 44 - width : 44
  const capacity = titleCapacity(panel)
  const first = Math.floor(Math.max(0, panel.index) / capacity) * capacity
  const count = Math.min(capacity, panel.items.length - first)
  const compact = count > titleRows
  const top = compact ? 143 : 156 + (count < 4 && !root ? (titleRows - count) * 14 : 0)
  const stride = compact ? 43 : 48
  const rows: TitleRow[] = []
  for (let i = 0; i < count; i++) {
    const index = first + i
    const key = panel.items[index].key
    const box = { x, y: top + i * stride, w: width, h: compact ? 42 : 46 }
    const buttons = panel.items[index].adjustable
    rows.push({
      key,
      index,
      box,
      ...(buttons && {
        minus: { x: x + width - (key === 'touch' ? 210 : 174), y: box.y, w: 44, h: box.h },
        plus: { x: x + width - 44, y: box.y, w: 44, h: box.h },
      }),
    })
  }
  const more = pages > 1 || panel.items.length > capacity
  const canBack = depth > 1 || mode !== 'start'
  const left = canBack ? 176 : 44
  const right = more ? 228 : 38
  return {
    style: { ...style, side: center ? 'center' : (style.side ?? 'left') },
    title: { x, y: 46, w: width, h: 68 },
    subtitle: { x, y: 116, w: width, h: 26 },
    rows,
    hint: { x: left, y: 369, w: 768 - left - right, h: 40 },
    ...(canBack && { back: { x: 34, y: 362, w: 126, h: 54 } }),
    ...(more && { previous: { x: 565, y: 362, w: 54, h: 54 }, next: { x: 680, y: 362, w: 54, h: 54 } }),
  }
}

/** @brief 布局插件写入非法矩形或重复行键时由样式管线拒绝该层。 */
export function validateTitle(layout: TitleLayout) {
  const rect = (r: Rect) => {
    if (!r || ![r.x, r.y, r.w, r.h].every(Number.isFinite) || r.w <= 0 || r.h <= 0)
      throw RangeError('标题页矩形无效')
  }
  const ids = new Set<string>()
  rect(layout.title)
  rect(layout.subtitle)
  rect(layout.hint)
  for (const r of [layout.previous, layout.next, layout.back]) if (r) rect(r)
  if (!Array.isArray(layout.rows)) throw TypeError('标题页没有行布局')
  for (const row of layout.rows) {
    if (!row.key || ids.has(row.key) || !Number.isSafeInteger(row.index) || row.index < 0)
      throw TypeError('标题页行键或位置无效')
    ids.add(row.key)
    rect(row.box)
    if (row.minus) rect(row.minus)
    if (row.plus) rect(row.plus)
  }
  const s = layout.style
  if (s.side !== undefined && !titleSides.includes(s.side)) throw RangeError('标题页对齐方式无效')
  for (const n of [s.size, s.headingSize])
    if (n !== undefined && (!Number.isFinite(n) || n < 1)) throw RangeError('标题页字号无效')
  for (const c of [s.font, s.accent, s.cursor, s.color])
    if (c !== undefined && typeof c !== 'string') throw TypeError('标题页样式无效')
}

/** @brief 仅命中实际显示的行。空处的点击不会重复提交当前项。 */
export function titleHit(layout: TitleLayout, p: Point) {
  const hit = (r?: Rect) => !!r && p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h
  if (hit(layout.previous)) return 'previous' as const
  if (hit(layout.next)) return 'next' as const
  if (hit(layout.back)) return 'back' as const
  for (let i = layout.rows.length - 1; i >= 0; i--) {
    const row = layout.rows[i]
    if (hit(row.minus)) return { key: row.key, direction: -1 }
    if (hit(row.plus)) return { key: row.key, direction: 1 }
    if (hit(row.box)) return { key: row.key, direction: 0 }
  }
}
