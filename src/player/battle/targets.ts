/** @file 目标选择表。每行、每项属性与状态标记可独立替换。 */
import { targetReadout, type MenuButton, type TargetReadout, type Rect } from '../../engine/index.ts'
import { targetTools } from './hit.ts'
import { layers, type BattleView } from '../layers.ts'
import { styles } from '../styles.ts'
import { layoutBadges, drawBadges, type TargetBadge } from './badges.ts'
import { text } from '../paint.ts'
import { fitLabel, label, limit, type Typeface } from '../typography.ts'

/** @brief 一栏读数。fraction 在 0 至 1 之间。文字可用问号或留空，真实数值不会被改变。 */
export interface TargetMeter {
  id: string
  title: string
  fraction: number
  text: string
  fill: string
  empty: string
  ink?: string
}

/** @brief 一个目标的名称、图标和读数。默认 HP 向上取整，饶恕值达到 100 时显示星标。 */
export interface TargetStyle extends Typeface {
  name?: string
  color?: string
  /** @brief 名字底部的第二种颜色。false 保持纯色。 */
  accent?: string | false
  badges?: readonly TargetBadge[]
  meters?: readonly TargetMeter[]
  meterWidth?: number
  meterHeight?: number
  valueSize?: number
  headingSize?: number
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
}
/** @brief 一栏在逻辑画布上的位置。第一行另带列标题。 */
export interface TargetStatView extends TargetView {
  meter: TargetMeter
  rect: Rect
  heading: boolean
}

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

function defaults({ battle: b, button, target: t }: TargetRow): TargetStyle {
  const ready = t.mercy === 100
  const badges: TargetBadge[] = []
  if (ready) badges.push({ id: 'ready', color: gold, glyph: star })
  if (t.tired) badges.push({ id: 'tired', color: blue, glyph: sleep })
  for (const status of t.statuses ?? [])
    badges.push({
      id: status.id,
      color: status.harmful ? '#ff8294' : '#a6ffcd',
      text: b.i18n.resolve(status.name),
    })
  const hp = Math.max(0, t.hp) / t.maxHp
  const meters: TargetMeter[] = [
    {
      id: 'hp',
      title: 'HP',
      fraction: hp,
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
      text: t.mercy + '%',
      fill: '#ffdb22',
      empty: '#79421d',
    })
  }
  return {
    name: button.opt.text,
    color: ready ? gold : t.tired ? blue : t.hp ? '#fff' : '#ff6571',
    accent: ready && t.tired ? blue : false,
    meters,
    badges,
  }
}

/** @brief 高对比像素条。文字宽度按实际字体测量，越界读数只裁剪图形。 */
export function paintTargetStat({ c, style, meter, rect, button, heading }: Readonly<TargetStatView>) {
  const { x, y, w, h } = rect
  const f = Number.isFinite(meter.fraction) ? Math.min(1, Math.max(0, meter.fraction)) : 0
  if (heading)
    label(
      c,
      meter.title,
      x + 2,
      button.y - 8,
      w - 4,
      limit(style.headingSize, 16, 10, 16),
      '#fff',
      style.font,
    )
  c.fillStyle = meter.empty
  c.fillRect(x, y, w, h)
  c.fillStyle = meter.fill
  c.fillRect(x, y, Math.ceil(f * w), h)
  if (!meter.text || h < 12) return
  const size = limit(style.valueSize, 18, 10, h + 2)
  const cy = y + Math.floor(h / 2)
  const fit = fitLabel(c, meter.text, w - 8, size, 10, style.font)
  if (!fit.value) return
  const left = x + 5
  for (const [dx, dy] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [1, 1],
  ])
    label(c, fit.value, left + dx, cy + dy, w - 6, fit.size, '#140709', style.font)
  label(c, fit.value, left, cy, w - 6, fit.size, meter.ink ?? '#fff', style.font)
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
  const { c, battle, button, style } = view
  const { x, y, w, h } = button
  const cy = y + Math.floor(h / 2),
    gap = 18
  const meters = Array.isArray(style.meters)
    ? style.meters.slice(0, Math.max(0, Math.floor((w - 160) / 76)))
    : []
  const count = meters.length
  const width = limit(
    style.meterWidth,
    124,
    48,
    Math.max(48, Math.floor((w - 160) / Math.max(count, 1)) - gap),
  )
  const height = limit(style.meterHeight, 18, 4, Math.max(4, h - 2))
  const right = x + w - 12
  const start = count ? right + gap - count * (gap + width) : right + gap
  const heading = button.index % 3 === 0 && y >= 18
  meters.forEach((meter: TargetMeter, i: number) => {
    const rect = { x: start + i * (gap + width), y: cy - Math.floor(height / 2), w: width, h: height }
    const stat = { ...view, meter, rect, heading }
    layers.stat.draw(battle.events, stat, () => paintTargetStat(stat))
  })
  const left = x + Math.min(46, Math.max(20, Math.floor(w * 0.16)))
  const space = start - gap - left
  if (space < 10) return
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
}

export function targetRow(v: BattleView, button: MenuButton, theme?: TargetStyle) {
  const { battle: b, c } = v
  const target = targetReadout(b, button.opt)
  if (!target) return
  const row = { ...v, target, button, selected: button.index === b.cursor }
  const style = styles.target.resolve(b.events, { ...defaults(row), ...theme }, row)
  const view = { ...row, style }
  c.save()
  c.beginPath()
  c.rect(
    button.x,
    button.y - (button.index % 3 === 0 ? 17 : 0),
    button.w,
    button.h + (button.index % 3 === 0 ? 17 : 0),
  )
  c.clip()
  layers.target.draw(b.events, view, () => paintTarget(view))
  c.restore()
}

export function targetMessage({ c, battle: b }: BattleView, button: MenuButton) {
  const controls = targetTools(b, button)
  for (const t of controls)
    text(c, t.label, t.x + 1, t.y + 9, 15, t.action === 'back' ? '#b7acc7' : '#ffcd6e', 'left', t.w - 2)
  if (b.message) {
    const offset = controls.length > 1 ? 170 : 82
    text(
      c,
      b.message,
      button.x + offset,
      button.y - 8,
      16,
      '#ff746e',
      'left',
      Math.max(0, button.w - 295 - offset),
    )
  }
}
