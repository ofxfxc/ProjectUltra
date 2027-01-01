/** @file 目标选择表。每行、每项属性与状态标记可独立替换。 */
import { placeDock } from '../guide/button.ts'
import { projectMeters } from './target-forecast.ts'
import { targetLayout, type TargetColumn } from './target-geometry.ts'
import { departureSeal, targetReadout, type MenuButton, type TargetReadout } from '../../engine/index.ts'
import { paintTargetStat } from './target-stat.ts'
export { paintTargetStat } from './target-stat.ts'
import { targetTools } from './hit.ts'
import { layers, type BattleView } from '../layers.ts'
import { styles } from '../styles.ts'
import { layoutBadges, drawBadges, type TargetBadge } from './badges.ts'
import { describeStatus } from './target-notes.ts'
import { text } from '../paint.ts'
import { fitLabel, label, limit, type Typeface } from '../typography.ts'

/** @brief 一栏读数。fraction 在 0 至 1 之间。文字可用问号或留空，真实数值不会被改变。 */
export interface TargetMeter {
  id: string
  title: string
  fraction: number
  /** @brief 可选的新位置。按 0 到 1 表达本栏的试算值，主动填写时优先于内置的回合试算。 */
  next?: number
  /** @brief 聚焦此行时加入名牌的预览说明。 */
  previewNote?: string
  text: string
  fill: string
  empty: string
  ink?: string
  /** @brief 当前阶段的阈值，单位比例。省略时没有刻度。 */
  limit?: number
  /** @brief 暂不可用时的文字说明。标记和进度分别保留。 */
  locked?: string
}

/** @brief 一个目标的名称、图标和读数。默认 HP 向上取整，饶恕值达到 100 时显示星标。 */
export interface TargetStyle extends Typeface {
  name?: string
  color?: string
  /** @brief 名字底部的第二种颜色。false 保持纯色。 */
  accent?: string | false
  badges?: readonly TargetBadge[]
  meters?: readonly TargetMeter[]
  /** @brief 试算当前行动和已选队列。focused 只算选中行，candidates 分别假定选中每个候选。默认关闭。 */
  forecast?: 'hidden' | 'focused' | 'candidates'
  /** @brief 试算后增加和减少的条纹色。 */
  gainColor?: string
  lossColor?: string
  meterWidth?: number
  meterHeight?: number
  valueSize?: number
  headingSize?: number
  /** @brief 行动限制标记的颜色。 */
  lockColor?: string
  /** @brief 页头的列名与状态标记可单独显示或隐藏。 */
  headings?: 'native' | 'hidden'
  /** @brief 默认在名称截断或属性受限时补充目标名牌。战斗错误提示不受此项影响。 */
  caption?: 'auto' | 'always' | 'hidden'
  /** @brief 聚焦后的补充行。多阶段情报和状态详情可以分别开放。 */
  phaseInfo?: 'hidden' | 'stage' | 'clock'
  statusInfo?: 'hidden' | 'turns' | 'effects'
  /** @brief 名牌期望中心、每页停留秒数及行内状态字号。 */
  captionX?: number
  captionY?: number
  captionSeconds?: number
  /** @brief 固定第几页（从 0 开始）。省略则按间隔轮换，可用作单步审阅或自定义翻页。 */
  captionPage?: number
  badgeSize?: number
  badgesMode?: 'native' | 'focused' | 'symbols' | 'hidden'
}

/** @brief 目标列表的实际行和当前光标。 */
export interface TargetRow extends BattleView {
  target: TargetReadout
  button: MenuButton
  selected: boolean
}
/** @brief 样式合并后的单行，可直接交给 paintTarget 重绘。 */
export interface TargetView extends TargetRow {
  style: TargetStyle
  /** @brief 仅在允许试算且能静态计算时提供。前值是结算前总量，后值含本轮已排入的指令与当前候选。 */
  tpEstimate?: { readonly before: number; readonly after: number; readonly perfect: boolean }
}
/** @brief 一栏在逻辑画布上的位置。第一行另带列标题。 */
export interface TargetStatView extends TargetView, TargetColumn {}

const star = [
  '....#....',
  '...###...',
  '...###...',
  '#########',
  '.#######.',
  '..#####..',
  '.###.###.',
  '.##...##.',
]
const sleep = [
  '......#####',
  '.........#.',
  '........#..',
  '.......#...',
  '#####.#####',
  '...#.......',
  '..#........',
  '.#.........',
  '#####......',
]
const gold = '#fff036',
  blue = '#62bdff'

function defaults({ battle: b, button, target: t, selected }: TargetRow): TargetStyle {
  const locked = departureSeal(t, 'spare')
  const restless = departureSeal(t, 'pacify')
  const ready = !locked && t.mercy === 100
  const badges: TargetBadge[] = []
  if (ready) badges.push({ id: 'ready', color: gold, glyph: star })
  if (t.tired) badges.push({ id: 'tired', color: restless ? '#938baa' : blue, glyph: sleep })
  for (const status of t.statuses ?? [])
    badges.push({
      id: status.id,
      color: status.seal ? '#ffbc78' : status.harmful ? '#ff8294' : '#a6ffcd',
      text: b.i18n.resolve(status.name),
      ...(selected && describeStatus(b.i18n, status, t.side)),
    })
  const hp = Math.max(0, t.hp) / t.maxHp
  const meters: TargetMeter[] = [
    {
      id: 'hp',
      title: 'HP',
      fraction: hp,
      ...(t.hpFloor !== undefined && { limit: t.hpFloor / t.maxHp }),
      text:
        t.side === 'party' ? t.hp + '/' + t.maxHp : Math.ceil((100 * Math.max(0, t.hp)) / t.maxHp) + '%',
      fill: '#18cf42',
      empty: '#9b1735',
    },
  ]
  if (t.mercy !== undefined) {
    const title = b.i18n.t('ui.mercy')
    meters.push({
      id: 'mercy',
      title: title === 'ui.mercy' ? 'MERCY' : title,
      fraction: t.mercy / 100,
      ...(locked && { locked: b.i18n.resolve(locked.name) }),
      ...(t.mercyCap !== undefined && { limit: t.mercyCap / 100 }),
      text: t.mercy + '%',
      fill: '#ffdb22',
      empty: '#79421d',
    })
  }
  return {
    name: button.opt.text,
    color: ready ? gold : t.tired && !restless ? blue : t.hp ? '#fff' : '#ff6571',
    accent: ready && t.tired && !restless ? blue : false,
    meters,
    badges,
  }
}

function nameInk({ style, c, time }: TargetView, cy: number, size: number) {
  const base = style.color ?? '#fff'
  if (!style.accent) return base
  const paint = c.createLinearGradient?.(0, cy - size * 0.45, 0, cy + size * 0.45)
  if (!paint) return base
  // 先交给画布解析 CSS 颜色。非法值沿用之前的有效色，不让整行因 addColorStop 失败而消失。
  c.fillStyle = '#fff'
  c.fillStyle = base
  const middle = 0.5 + 0.09 * Math.sin(time * 3)
  paint.addColorStop(middle - 0.22, c.fillStyle)
  c.fillStyle = style.accent
  paint.addColorStop(middle + 0.22, c.fillStyle)
  return paint
}

/** @brief 在按钮的实际范围内先分配状态列，再按剩余宽度排版名字和标记。 */
export function paintTarget(view: Readonly<TargetView>) {
  drawRow(view, targetLayout(view.button, view.style))
}
function drawRow(view: Readonly<TargetView>, layout: ReturnType<typeof targetLayout>) {
  const { c, battle, button, style } = view
  const { x, y, w, h } = button
  const { left, center: cy, space, columns } = layout
  for (const column of columns) {
    const stat = { ...view, ...column }
    layers.stat.draw(battle.events, stat, () => paintTargetStat(stat))
  }
  if (space < 10) return true
  const { marks, reserve } = layoutBadges(view, space)
  const size = limit(style.size, 24, 10, h)
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  const fit = label(
    c,
    style.name ?? button.opt.text,
    left,
    cy,
    space - reserve,
    size,
    nameInk(view, cy, size),
    style.font,
  )
  drawBadges(view, marks, left + Math.ceil(fit.width))
  c.restore()
  return fit.value !== (style.name ?? button.opt.text)
}

export function targetRow(
  v: BattleView,
  button: MenuButton,
  theme?: TargetStyle,
  header?: readonly TargetColumn[],
) {
  const { battle: b, c } = v
  const target = targetReadout(b, button.opt)
  if (!target) return
  const row = { ...v, target, button, selected: button.index === b.cursor }
  const { style, tpEstimate } = projectMeters(
    row,
    styles.target.resolve(b.events, { ...defaults(row), ...theme }, row),
  )
  const view: TargetView = { ...row, style, ...(tpEstimate ? { tpEstimate } : {}) }
  const layout = targetLayout(button, style, header)
  c.save()
  c.beginPath()
  c.rect(
    button.x,
    button.y - (button.index % 3 === 0 ? 17 : 0),
    button.w,
    button.h + (button.index % 3 === 0 ? 17 : 0),
  )
  c.clip()
  let clipped: boolean | undefined
  try {
    layers.target.draw(b.events, view, () => {
      clipped = drawRow(view, layout)
    })
  } finally {
    c.restore()
  }
  return {
    headingRight: layout.headingRight,
    view,
    clipped,
    header: style.headings === 'hidden' ? [] : layout.columns,
  }
}

export function targetMessage(
  { c, battle: b }: BattleView,
  button: MenuButton,
  right = button.x + button.w - 295,
) {
  const controls = targetTools(b, button)
  for (const t of controls)
    text(c, t.label, t.x + 1, t.y + 9, 15, t.action === 'back' ? '#b7acc7' : '#ffcd6e', 'left', t.w - 2)
  let offset = controls.length > 1 ? 170 : 82
  const inspect = placeDock(b, button, button.x + offset, right)
  if (inspect) {
    const r = inspect.rect
    text(c, inspect.label, r.x + 1, r.y + 9, 15, '#79fff1', 'left', r.w - 2)
    offset += r.w + 4
  }
  const available = Math.max(0, right - button.x - offset)
  if (b.message && fitLabel(c, b.message, available, 16).value !== b.message) return b.message
  if (b.message) {
    text(c, b.message, button.x + offset, button.y - 8, 16, '#ff746e', 'left', available)
  }
  return ''
}
