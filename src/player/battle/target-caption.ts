/** @file 目标说明。只读取样式层允许展示的名称和标记，避开默认站位与移动过的按钮。 */
import type { Rect, MenuButton } from '../../engine/index.ts'
import { layers } from '../layers.ts'
import { fitLabel, label } from '../typography.ts'
import { enemySlots, enemyPlacement, partyPlacement } from './formation.ts'
import type { TargetView } from './targets.ts'

/** @brief 名称被截短、属性受限或说明栏空间不足时的目标说明。 */
export interface TargetCaptionView extends TargetView {
  rect: Rect
  name: string
  note: string
  warning: boolean
}

/** @brief 枚举上下两行与场地中段的横向空位。留给人物的范围取自当前阵型。 */
export function captionSpace(blocks: readonly Rect[], width: number, height: number): Rect | undefined {
  let best: Rect | undefined
  for (const y of [254 - height, 8, 129 - Math.round(height / 2)]) {
    const row = blocks.filter((b) => b.y < y + height && b.y + b.h > y).sort((a, b) => a.x - b.x)
    let left = 76
    for (const b of [...row, { x: 762, w: 0 }]) {
      const free = b.x - left
      const w = Math.min(width, free)
      if (w >= 56 && (!best || w > best.w)) {
        const x = Math.min(b.x - w, Math.max(left, Math.round(334 - w / 2)))
        best = { x, y, w, h: height }
        if (w === width) return best
      }
      left = Math.max(left, b.x + b.w)
    }
  }
  return best
}

function bodies({ battle: b }: TargetView, buttons: readonly MenuButton[]) {
  const slots = enemySlots(b)
  const occupied: Rect[] = buttons.map(({ x, y, w, h }) => ({
    x: x - 2,
    y: y - 20,
    w: w + 4,
    h: h + 24,
  }))
  for (const i of slots) {
    const { x, y, scale, clearance } = enemyPlacement(b, i, 0, 0, slots)
    const width = Math.max(Math.ceil(108 * scale), Math.ceil(clearance ?? 0))
    const h = Math.ceil(92 * scale)
    occupied.push({ x: x - width - 44, y: y - h - 6, w: width * 2 + 50, h: h * 2 + 12 })
  }
  const members = b.combat.fielded
  for (const i of members) {
    const { x, y, scale } = partyPlacement(b, i, 0, members)
    const r = Math.ceil(52 * scale)
    occupied.push({ x: x - r - 8, y: y - 2 * r + 6, w: 2 * r + 16, h: 2 * r + 6 })
  }
  return occupied
}

/** @brief 绘制一个可单独替换的目标名牌。只压缩到整数小字号，过长时在字素间省略。 */
export function paintTargetCaption({
  c,
  name,
  note,
  rect,
  style,
  warning,
}: Readonly<TargetCaptionView>) {
  const { x, y, w, h } = rect
  c.fillStyle = '#05020d'
  c.fillRect(x, y, w, h)
  c.fillStyle = warning ? '#ff746e' : (style.color ?? '#ffffff')
  c.fillRect(x, y, 3, h)
  label(c, name, x + 10, y + 14, w - 16, 20, style.color ?? '#fff', style.font)
  if (note)
    label(
      c,
      note,
      x + 10,
      y + 35,
      w - 16,
      16,
      warning ? '#ff877d' : (style.lockColor ?? '#ffbc78'),
      style.font,
    )
}

/** @internal 不重复访问菜单函数。匿名和隐藏属性的样式不通过名牌泄漏原始读数。 */
export function drawTargetCaption(
  view: TargetView,
  buttons: readonly MenuButton[],
  clipped: boolean,
  notice: string,
) {
  const { c, style, battle } = view
  const warning = !!notice
  if (!warning && style.caption === 'hidden') return
  const name = style.name ?? view.button.opt.text
  const meter = style.meters?.find((m) => m.locked)
  const note = notice || (meter ? meter.title + ' × ' + meter.locked : '')
  if (!note && !clipped && style.caption !== 'always') return
  const measure = (s: string, size: number) =>
    Math.ceil(fitLabel(c, s, 424, size, size, style.font).width)
  const width = Math.max(76, measure(name, 20) + 20, measure(note, 16) + 20)
  const rect = captionSpace(bodies(view, buttons), width, note ? 48 : 28)
  if (!rect) return
  const panel = { ...view, name, note, rect, warning }
  layers.targetCaption.draw(battle.events, panel, () => paintTargetCaption(panel))
}
