/** @file 费用和作者自定的 TP 门槛。读数与标记都使用实际槽体的朝向、填充范围和开场坐标。 */
import type { Encounter, Rect } from '../../engine/index.ts'
import { horizontal, tensionLevel } from './gauge-geometry.ts'
import type { TensionStyle, TensionPart } from './gauge.ts'

/** @brief 标记的百分数 at 取 0 至 100。自动生成的魔法费用同时给出原阵列的 actor 和技能下标 skill。 */
export interface TensionMark {
  readonly id: string
  readonly at: number
  readonly actor?: number
  readonly skill?: number
}
/** @brief 相同费用合并为一个刻度，marks 保留每一项。state 只说明 TP 预算，不保证满足行动的其他前提。 */
export interface TensionMarkView extends TensionPart {
  readonly marks: readonly TensionMark[]
  readonly state: 'ready' | 'locked' | 'held' | 'income'
  readonly rect: Rect
  readonly edge: 'left' | 'right' | 'top' | 'bottom'
  readonly ink: string
}

/** @brief 自定义门槛与当前在场者的非零魔法费用。按照百分比排序，相同费用保持原顺序。 */
export function tensionMarks(
  b: Encounter,
  s: Pick<TensionStyle, 'marks' | 'skills'> = {},
): TensionMark[] {
  const marks: TensionMark[] = []
  for (const m of s.marks ?? []) if (Number.isFinite(m.at) && m.at >= 0 && m.at <= 100) marks.push(m)
  const { party, actor } = b.combat
  if (s.skills === 'team' || s.skills === 'actor')
    for (let i = 0; i < party.length; i++) {
      const h = party[i]
      if (h.reserve || h.hp <= 0 || (s.skills === 'actor' && i !== actor)) continue
      for (const [j, skill] of h.skills.entries()) {
        if (skill.cost <= 0 || skill.cost > 100) continue
        marks.push({ at: skill.cost, id: 'skill/' + (h.id ?? i) + '/' + j, actor: i, skill: j })
      }
    }
  return marks.sort((a, b) => a.at - b.at)
}

function marker(view: Readonly<TensionPart>, marks: TensionMark[]): TensionMarkView {
  const { layout, readout, amount, style } = view
  const { track: t } = layout
  const at = marks[0].at
  const pos = tensionLevel(layout, at)
  const wide = horizontal(layout.flow)
  const far = wide ? t.y + t.h < 265 : t.x + t.w < 762 && (layout.side !== 'right' || t.x < 6)
  const edge = wide ? (far ? 'bottom' : 'top') : far ? 'right' : 'left'
  const rect = wide
    ? { x: pos - 2, y: far ? t.y + t.h - 2 : t.y - 5, w: 5, h: 7 }
    : { x: far ? t.x + t.w - 2 : t.x - 5, y: pos - 2, w: 7, h: 5 }
  const settled = view.battle.stage === 'log' ? amount : readout.total
  const state = amount >= at ? (settled >= at ? 'ready' : 'income') : settled >= at ? 'held' : 'locked'
  const ink =
    state === 'ready'
      ? (style.reached ?? '#fff8ba')
      : state === 'held'
        ? (style.reserved ?? '#bc76ff')
        : state === 'income'
          ? (style.income ?? '#55faca')
          : (style.unreached ?? '#95859b')
  return { ...view, rect, marks, edge, state, ink }
}

/** @brief 为每个不同的费用求画面位置。相邻刻度共存时先绘制离余额较远的，避免盖住最接近的提示。 */
export function tensionMarkLayout(view: Readonly<TensionPart>): TensionMarkView[] {
  const { style, battle } = view
  if (!style.marks?.length && (!style.skills || style.skills === 'hidden')) return []
  const groups: TensionMark[][] = []
  for (const mark of tensionMarks(battle, style)) {
    const last = groups.at(-1)
    if (last?.[0].at === mark.at) last.push(mark)
    else groups.push([mark])
  }
  const distance = (row: TensionMark[]) => Math.abs(row[0].at - view.amount)
  return groups.sort((a, b) => distance(b) - distance(a)).map((group) => marker(view, group))
}

/** @brief 朝向槽内的像素箭头。亮色为已达到，紫色为已预留，青色为本轮计划带来的收入。 */
export function paintTensionMark({ c, ink, rect: r, edge, state }: TensionMarkView) {
  const horizontal = edge === 'left' || edge === 'right'
  const forward = edge === 'left' || edge === 'top'
  const stripe = (offset: number, width: number, color: string) => {
    const pos = forward ? offset : 6 - offset
    c.fillStyle = color
    if (horizontal) c.fillRect(r.x + pos, r.y + 2 - width, 1, 2 * width + 1)
    else c.fillRect(r.x + 2 - width, r.y + pos, 2 * width + 1, 1)
  }
  for (let i = 0; i < 7; i++) stripe(i, Math.min(2, 6 - i), '#08030b')
  for (let i = 1; i < 6; i++) stripe(i, Math.min(1, 5 - i), ink)
  if (state === 'locked') stripe(2, 0, '#08030b')
}
