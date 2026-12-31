/** @file 悬在战场侧边的 TP 条。数值来自结算，前沿与尾迹只用表现时钟。 */
import { tensionReadout, type Rect, type TensionReadout } from '../../engine/index.ts'
import { shown, type Motion } from '../effects/motion.ts'
import { layers, type BattleView } from '../layers.ts'
import { styles } from '../styles.ts'
import { limit, type Typeface } from '../typography.ts'
import {
  tensionLayout,
  tensionLevel,
  horizontal,
  type TensionFlow,
  type TensionLayout,
} from './gauge-geometry.ts'
import { tensionMarkLayout, paintTensionMark, type TensionMark } from './gauge-marks.ts'
import { paintTensionLabel } from './gauge-label.ts'
import { glint, type Ink } from '../paint.ts'

/** @brief x、y 指槽的左上角。默认预留 36 像素给侧标。时长为秒，0 关闭入场。 */
export interface TensionStyle extends Typeface {
  x?: number
  y?: number
  /** @brief 填充方向。默认 up，横置时沿用同一组厚度与长度，读数仍然正立。 */
  flow?: TensionFlow
  /** @brief 槽体厚度。 */
  width?: number
  /** @brief 槽体长度。竖槽最多 267，横槽最多 544。 */
  height?: number
  enter?: number
  title?: string
  /** @brief 读数背板颜色。labelOpacity 为 0 时沿用透明底。 */
  labelBack?: string
  /** @brief 读数背板强度 0 至 100，默认 0。与槽体、数值、入场动画分别合成。 */
  labelOpacity?: number
  fill?: string
  dark?: string
  full?: string
  edge?: string
  empty?: string
  cost?: string
  shortfall?: string
  reserved?: string
  /** @brief 尚未结算的回合内收入。 */
  income?: string
  ink?: string
  darkFull?: string
  labelSide?: 'auto' | 'left' | 'right' | 'hidden'
  /** @brief 默认使用点阵和 MAX，printed 使用字体，numeric 在满槽时仍写 100%。 */
  digits?: 'native' | 'printed' | 'numeric'
  /** @brief 均分轨道的内部刻度数量，0 至 10。 */
  ticks?: number
  /** @brief 可选的技能费用刻度。actor 只标当前选令者，team 标所有可行动成员。 */
  skills?: 'hidden' | 'actor' | 'team'
  marks?: readonly TensionMark[]
  reached?: string
  unreached?: string
  /** @brief 不显示标题和数字，便于另一个组件单独接管读数。 */
  meterOnly?: boolean
}

/** @brief amount 跟随当前演出拍点，front 和 trail 为平滑后的百分比。readout 是逻辑层即时读数。 */
export interface TensionView extends BattleView {
  readout: TensionReadout
  style: TensionStyle
  amount: number
  front: number
  trail: number
  opening: number
  pulse: number
}

/** @brief 槽体与侧标分别进入独立的画笔层。两者共享同一位置与换色结果。 */
export interface TensionPart extends TensionView {
  layout: TensionLayout
  color: string
}

function shell(c: Ink, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x + 3, y, w - 6, h)
  c.fillRect(x, y + 3, w, h - 6)
}

/** @brief 消费预览在余额足够时标出扣除区间，不足时额外标出缺口。 */
function preview({ c, layout, readout, amount, style, time }: Readonly<TensionPart>) {
  const bill = readout.cost
  if (!(bill > 0)) return
  const { x, w } = layout.fill
  const top = tensionLevel(layout, amount)
  const end = tensionLevel(layout, amount - bill)
  const price = tensionLevel(layout, bill)
  const missing = bill > amount
  const cost = style.cost ?? '#fff4ad'
  const warning = style.shortfall ?? '#fc294b'
  c.save()
  c.globalAlpha *= 0.5 + 0.24 * Math.sin(time * 9)
  c.fillStyle = cost
  c.fillRect(x, top, w, Math.max(0, end - top))
  if (missing) {
    c.fillStyle = warning
    c.fillRect(x, price, w, Math.max(0, top - price))
  }
  c.restore()
  c.fillStyle = missing ? warning : cost
  c.fillRect(x - 2, missing ? price : end - 2, w + 4, 2)
}

/** @brief 排队中的净收支单独占右缘，叠加在动画和花费之后。战报只播放已经结算的读数。 */
function budget({ c, layout, readout, style, battle }: Readonly<TensionPart>) {
  if (readout.total === readout.available || battle.stage === 'log') return
  const stored = tensionLevel(layout, readout.total),
    plan = tensionLevel(layout, readout.available)
  const { x, w } = layout.fill
  const track = Math.min(3, Math.max(1, Math.floor(w / 4)))
  c.fillStyle = stored < plan ? (style.reserved ?? '#bc76ff') : (style.income ?? '#55faca')
  c.fillRect(x + w - track, Math.min(stored, plan), track, Math.abs(plan - stored))
}

/** @brief 槽体、尾迹、消费区间和收支。可以只替换本层并保留默认侧标。 */
export function paintTensionFill(view: Readonly<TensionPart>) {
  const { layout, c } = view
  const {
    flow,
    track: { x, y, w, h },
  } = layout
  if (!flow || flow === 'up') return vertical(view)
  // 以整数轴交换做刚体变换。槽内所有像素共用一个绘制过程，插件仍收到画布坐标。
  const width = horizontal(flow) ? h : w,
    height = horizontal(flow) ? w : h
  c.save()
  try {
    if (flow === 'right') c.transform(0, 1, -1, 0, x + w, y)
    else if (flow === 'left') c.transform(0, -1, 1, 0, x, y + h)
    else c.transform(-1, 0, 0, -1, x + w, y + h)
    vertical({
      ...view,
      layout: {
        ...layout,
        flow: 'up',
        track: { x: 0, y: 0, w: width, h: height },
        fill: { x: 4, y: 4, w: width - 8, h: height - 8 },
      },
    })
  } finally {
    c.restore()
  }
}

function vertical(view: Readonly<TensionPart>) {
  const { c, time, layout, color, readout, amount, front, trail, style, pulse } = view
  const { x, y, w, h } = layout.track
  const full = amount === 100
  const lit = readout.darkness ? '#79e1ff' : '#ffe26d'
  const level = tensionLevel(layout, front),
    old = tensionLevel(layout, trail)
  const edge = style.edge ?? (full ? '#fff69a' : '#d4d1d8')
  const spent = style.shortfall ?? '#fc294b'
  const bottom = y + h - 4
  c.save()
  shell(c, x - 2, y - 2, w + 4, h + 4, '#040206')
  shell(c, x, y, w, h, edge)
  c.fillStyle = '#0c0713'
  c.fillRect(x + 2, y + 2, w - 4, h - 4)
  c.fillStyle = style.empty ?? '#391524'
  c.fillRect(x + 4, y + 4, w - 8, h - 8)
  c.fillStyle = color
  c.fillRect(x + 4, level, w - 8, bottom - level)
  if (level !== old) {
    c.fillStyle = level > old ? spent : lit
    c.fillRect(x + 4, Math.min(old, level), w - 8, Math.abs(old - level))
  }
  preview(view)
  const ticks = limit(style.ticks, 0, 0, 10)
  for (let i = 1; i <= ticks; i++) {
    c.fillStyle = edge
    c.fillRect(
      x + 1,
      tensionLevel(layout, (100 * i) / (ticks + 1)) - 1,
      Math.min(7, Math.floor(w / 3)),
      2,
    )
  }
  if (front > 0) {
    c.fillStyle = full ? '#ffffc2' : '#fff'
    c.fillRect(x + 2, level - 1, w - 4, 3)
    c.fillRect(x - 2, level - 1, 4, 3)
    if (pulse > 0) glint(c, x + w - 3, level, 3 + 7 * pulse, lit)
    if (full) {
      const k = (time * 1.25) % 1
      c.save()
      c.globalAlpha *= Math.sin(k * Math.PI)
      glint(c, x + w - 2, Math.round(y + h - (h - 8) * k), 5, '#fff9a2')
      c.restore()
    }
  }
  budget(view)
  c.restore()
}

/** @brief 既可替换整个 TP 组件，也可以通过 gaugeFill 和 gaugeLabel 只替换一个部分。 */
export function paintTension(view: Readonly<TensionView>) {
  return paintGauge(view, tensionLayout(view.style, view.opening))
}

function paintGauge(view: Readonly<TensionView>, layout: TensionLayout) {
  const { style, battle, amount, readout } = view
  const full = amount === 100
  const color = readout.darkness
    ? full
      ? (style.darkFull ?? '#78e7ff')
      : (style.dark ?? '#168aff')
    : full
      ? (style.full ?? '#ffec39')
      : (style.fill ?? '#ff8b18')
  const part = { ...view, layout, color }
  layers.gaugeFill.draw(battle.events, part, () => paintTensionFill(part))
  for (const mark of tensionMarkLayout(part))
    layers.gaugeMark.draw(battle.events, mark, () => paintTensionMark(mark))
  if (layout.label) layers.gaugeLabel.draw(battle.events, part, () => paintTensionLabel(part))
}

/** @brief 先应用主题和插件样式，再交给可替换的组件。 */
export function drawGauge(view: BattleView, motion: Motion, theme?: TensionStyle, occupied?: Rect[]) {
  const { battle, time } = view
  const readout = tensionReadout(battle)
  const style = styles.gauge.resolve(battle.events, { ...theme }, { battle, time, readout })
  const duration = Number.isFinite(style.enter) ? Math.max(0, style.enter!) : 0.32
  const opening = duration ? Math.max(0, Math.min(1, (time - motion.opening) / duration)) : 1
  const amount = motion.pose.tp
  const age = Math.max(0, time - motion.tp.start)
  const front = shown(motion.tp, time, 'front')
  const trail = shown(motion.tp, time)
  const gauge = {
    ...view,
    readout,
    style,
    amount,
    front,
    trail,
    opening,
    pulse: Math.max(0, 1 - age / 0.25),
  }
  const layout = tensionLayout(style, opening)
  if (occupied)
    for (const rect of [layout.track, layout.label]) {
      if (!rect) continue
      occupied.push({ x: rect.x - 8, y: rect.y - 6, w: rect.w + 16, h: rect.h + 12 })
    }
  layers.gauge.draw(battle.events, gauge, () => paintGauge(gauge, layout))
}
