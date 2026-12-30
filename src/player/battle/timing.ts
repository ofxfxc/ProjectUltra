/** @file 从同一条逻辑时间轴采样行进、可确认区与满伤区。画面缩放和翻转不改变判定。 */
import type { Encounter, Rect, StrikeLane } from '../../engine/index.ts'
import { layers } from '../layers.ts'
import { styles } from '../styles.ts'
import { frame, glint, text, type Ink } from '../paint.ts'
import { label, limit, type Typeface } from '../typography.ts'

/** @brief x、y 为整组判定条左上角，默认每行高 26。goal 是从出口到入口的比例，reverse 水平翻转轨道。 */
export interface StrikeStyle extends Pick<Typeface, 'font' | 'size'> {
  x?: number
  y?: number
  width?: number
  height?: number
  goal?: number
  reverse?: boolean
  name?: string
  color?: string
  empty?: string
  muted?: string
  perfect?: string
  edge?: string
  /** @brief 单行时的操作提示。空字符串隐藏。 */
  hint?: string
}

/** @brief index 是时间轴的原始行号，row 是可见行号。active 包含同一按键的所有人，ready 同时要求已进入确认窗口。 */
export interface StrikeContext {
  battle: Encounter
  lane: Readonly<StrikeLane>
  index: number
  row: number
  count: number
  extra: number
  active: boolean
  ready: boolean
  time: number
}

/** @brief 不裁切的逻辑像素坐标。perfectWidth 是单侧满伤宽度。time 为战斗的判定时钟，单位秒。 */
export interface StrikeView extends StrikeContext {
  c: Ink
  style: StrikeStyle
  bounds: Rect
  center: number
  name: string
  color: string
  entryX: number
  targetX: number
  cursorX: number
  perfectWidth: number
}

function laneView(
  c: Ink,
  context: StrikeContext,
  theme: StrikeStyle,
  color: string,
  y: number,
): StrikeView {
  const { battle, lane } = context
  const track = battle.timing!
  const style = styles.strike.resolve(battle.events, { ...theme }, context)
  const w = limit(style.width, 634, 40, 8192)
  const h = limit(style.height, 26, 12, 8192)
  const x = limit(style.x, 115, -8192, 8192)
  const bounds = {
    x,
    y:
      limit(style.y, y - Math.floor(((h - 26) * context.count) / 2) - 13, -8192, 8192) +
      context.row * (h + 5),
    w,
    h,
  }
  const goal = Math.max(5, Math.min(w - 10, limit((style.goal ?? 80 / 634) * w, 80, 0, w)))
  const targetX = x + (style.reverse ? w - goal : goal)
  const entryX = x + (style.reverse ? 2 : w - 2)
  const speed = (entryX - targetX) / track.lead
  const delta = (lane.judged ?? context.time) - lane.at
  const cursorX = targetX - Math.round(delta * speed)
  return {
    c,
    ...context,
    style,
    bounds,
    center: bounds.y + Math.floor(h / 2),
    name: style.name ?? battle.i18n.resolve(battle.combat.party[lane.actor].name),
    color: style.color ?? color,
    entryX,
    targetX,
    cursorX,
    perfectWidth: Math.round(track.perfect * Math.abs(speed)),
  }
}

/** @brief 绘制单行。允许装饰器完全替换，也可重用默认画笔叠加自定义反馈。 */
export function paintStrike(view: Readonly<StrikeView>) {
  const {
    c,
    style: s,
    color,
    bounds: b,
    targetX: goal,
    center: y,
    cursorX: x,
    lane,
    active,
    ready,
    name,
  } = view
  const muted = s.muted ?? '#665376',
    edge = s.edge ?? '#fff',
    perfect = s.perfect ?? '#ffe536'
  const dir = s.reverse ? -1 : 1
  const bottom = b.h - 4,
    top = b.y + 2,
    width = b.w - 4
  const perfectHalf = Math.max(2, view.perfectWidth)
  const { judged, quality } = lane
  c.save()
  if (name && b.x > 30)
    label(c, name, 21, y, b.x - 28, limit(s.size, Math.min(22, b.h - 4), 8, 64), color, s.font)
  frame(c, b.x, b.y, b.w, b.h, active ? color : muted, s.empty ?? '#040308', 2)
  c.beginPath()
  c.rect(b.x + 2, top, width, bottom)
  c.clip()
  const alpha = c.globalAlpha
  c.fillStyle = color
  c.globalAlpha = alpha * 0.45
  for (let i = 1; i * 34 < Math.abs(view.entryX - goal); i++)
    c.fillRect(goal + dir * i * 34, y - 1, 3, 3)
  c.fillStyle = perfect
  c.globalAlpha = alpha * (active ? 0.37 : 0.2)
  c.fillRect(goal - perfectHalf, top, 2 * perfectHalf, bottom)
  c.globalAlpha = alpha
  c.fillRect(goal - perfectHalf, top + 1, 2, bottom - 2)
  c.fillRect(goal + perfectHalf - 2, top + 1, 2, bottom - 2)
  c.fillStyle = edge
  c.fillRect(goal - 2, top, 4, bottom)
  if (judged !== undefined) {
    const tint = quality === 1 ? perfect : quality ? color : '#ff5361'
    const burst = Math.min(1, (view.time - judged) * 6)
    c.fillStyle = tint
    if (quality) c.fillRect(x - 3, top, 6, bottom)
    if (quality === 1) glint(c, x, y, Math.round((1 - burst) * 15 + 3), tint)
    label(
      c,
      quality ? Math.round(quality * 100) + '%' : view.battle.i18n.t('ui.miss'),
      view.entryX - dir * 12,
      y,
      Math.min(width - 16, 108),
      Math.min(18, bottom),
      tint,
      s.font,
      dir === 1 ? 'right' : 'left',
    )
  } else if ((x - view.entryX) * dir >= -2) {
    c.fillStyle = color
    const n = Math.min(4, Math.floor((bottom - 2) / 4))
    for (let j = -n; j <= n; j++)
      c.fillRect(view.entryX - dir * (14 - Math.abs(j) * 2) - 1, y + j * 2 - 1, 3, 2)
  } else {
    for (let j = 5; j > 0; j--) {
      c.globalAlpha = alpha * (6 - j) * 0.1
      c.fillStyle = color
      c.fillRect(x + dir * j * 6 - 2, top + 1, 4, bottom - 2)
    }
    c.globalAlpha = alpha
    frame(c, x - 5, top, 10, bottom, ready ? edge : color, ready ? color : muted, 2)
  }
  if (view.extra > 0) text(c, '+' + view.extra, view.entryX - dir * 43, y, 16, color)
  c.restore()
}

/** @brief 滚动时优先显示同拍出手的队员，其次保留前一行成绩并预告下一拍。 */
export function timing(c: Ink, battle: Encounter, colors: readonly string[], theme: StrikeStyle = {}) {
  const track = battle.timing
  if (!track?.next) return
  const { next, rows, time } = track
  const head = rows.indexOf(next)
  let together = 1
  while (rows[head + together] && Math.abs(rows[head + together].at - next.at) < 1e-8) together++
  const count = Math.min(3, rows.length)
  const first = Math.max(0, Math.min(head - (together < 3 ? 1 : 0), rows.length - count))
  const top = Math.round(379 - ((count - 1) * 31) / 2)
  for (let row = 0; row < count; row++) {
    const index = first + row,
      lane = rows[index]
    const active = index >= head && index < head + together
    const context = {
      battle,
      lane,
      row,
      index,
      count,
      extra: row === count - 1 ? Math.max(0, together - count) : 0,
      time,
      active,
      ready: active && track.ready,
    }
    const view = laneView(c, context, theme, colors[lane.actor] ?? '#fff', top)
    layers.strike.draw(battle.events, view, () => paintStrike(view))
    if (count === 1) {
      const hint =
        view.style.hint ?? battle.i18n.t('ui.timing', { hero: battle.combat.party[lane.actor].name })
      if (hint) text(c, hint, 384, 415, 18, '#fff', 'center', 719)
    }
  }
}
