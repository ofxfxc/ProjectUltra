/** @file 悬在战场侧边的 TP 条。数值来自结算，前沿与尾迹只用表现时钟。 */
import { tensionReadout, type TensionReadout } from '../../engine/index.ts'
import { shown, type Motion } from '../effects/motion.ts'
import { layers, type BattleView } from '../layers.ts'
import { styles } from '../styles.ts'
import { label, limit, type Typeface } from '../typography.ts'
import { glint, stamp, type Ink } from '../paint.ts'

/** @brief x、y 指槽的左上角。槽左侧预留 36 像素给标题和读数。时长为秒，0 关闭入场。 */
export interface TensionStyle extends Typeface {
  x?: number
  y?: number
  width?: number
  height?: number
  enter?: number
  title?: string
  fill?: string
  dark?: string
  full?: string
  edge?: string
  empty?: string
  cost?: string
  shortfall?: string
  reserved?: string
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

const tee = ['#######', '#######', '..###..', '..###..', '..###..', '..###..', '..###..']
const pee = ['######.', '#######', '##...##', '#######', '######.', '##.....', '##.....']

function lettering(c: Ink, x: number, y: number, n: number, style: TensionStyle, color: string) {
  if (style.meterOnly) return
  const size = limit(style.size, 24, 10, 32)
  const line = limit(style.lineHeight, size - 2, 10, 35)
  const print = (s: string, dx: number, dy: number, tint: string) => {
    label(c, s, x - 18 + dx, y + dy + 2, 32, size, '#050207', style.font, 'center')
    label(c, s, x - 18 + dx, y + dy, 32, size, tint, style.font, 'center')
  }
  if (style.title !== undefined || style.font) print(style.title ?? 'TP', 0, -line * 1.45, color)
  else {
    for (const offset of [2, 0]) {
      stamp(c, tee, x - 32, y - 45 + offset, 2, offset ? '#000' : color)
      stamp(c, pee, x - 21, y - 36 + offset, 2, offset ? '#000' : color)
    }
  }
  if (n === 100) {
    for (let i = 0; i < 3; i++) print('MAX'[i], -4 + i * 4, i * line, color)
  } else {
    print(String(n), 0, 0, '#fff')
    print('%', 2, line, '#fff')
  }
}

function shell(c: Ink, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x + 3, y, w - 6, h)
  c.fillRect(x, y + 3, w, h - 6)
}

/** @brief 绘制连续填充、收支尾迹、预留与不足。适用于自定义画笔调用或重定位。 */
export function paintTension(view: Readonly<TensionView>) {
  const { c, battle, time, amount, front, trail, style, opening, pulse, readout } = view
  const w = limit(style.width, 26, 12, 144),
    h = limit(style.height, 198, 32, 267)
  const left = limit(style.x, 38, 0, 768 - w)
  const x = left - Math.round((1 - opening) ** 3 * (left + w + 6))
  const y = limit(style.y, 30, 0, 271 - h)
  const bottom = y + h - 4
  const at = (p: number) => bottom - Math.round(((h - 8) * Math.min(100, Math.max(0, p))) / 100)
  const full = amount === 100
  const color = full
    ? (style.full ?? '#ffec39')
    : readout.darkness
      ? (style.dark ?? '#168aff')
      : (style.fill ?? '#ff8b18')
  const lit = readout.darkness && !full ? '#79e1ff' : '#ffe26d'
  const level = at(front),
    old = at(trail)
  const edge = style.edge ?? (full ? '#fff69a' : '#d4d1d8')
  const spent = style.shortfall ?? '#fc294b'
  const cost = style.cost ?? '#fff4ad'
  const stored = at(battle.stage === 'log' ? amount : readout.total)
  c.save()
  shell(c, x - 2, y - 2, w + 4, h + 4, '#040206')
  shell(c, x, y, w, h, edge)
  c.fillStyle = '#0c0713'
  c.fillRect(x + 2, y + 2, w - 4, h - 4)
  c.fillStyle = style.empty ?? '#391524'
  c.fillRect(x + 4, y + 4, w - 8, h - 8)
  // 已预留但尚未扣除的 TP 只占一根细轨。动画尾迹和预算互不覆盖。
  if (stored < at(amount)) {
    c.fillStyle = style.reserved ?? '#bc76ff'
    c.fillRect(x + w - 7, stored, 3, at(amount) - stored)
  }
  c.fillStyle = color
  c.fillRect(x + 4, level, w - 8, bottom - level)
  if (level !== old) {
    c.fillStyle = level > old ? spent : lit
    c.fillRect(x + 4, Math.min(old, level), w - 8, Math.abs(old - level))
  }
  const bill = readout.cost
  if (bill > 0) {
    const top = at(Math.max(bill, amount)),
      end = at(amount - bill)
    c.save()
    c.globalAlpha *= 0.48 + 0.19 * Math.sin(time * 9)
    c.fillStyle = bill > amount ? spent : cost
    c.fillRect(x + 4, top, w - 8, end - top)
    c.restore()
    c.fillStyle = bill > amount ? spent : cost
    c.fillRect(x + 2, bill > amount ? top : end - 2, w - 4, 2)
  }
  if (front > 0) {
    c.fillStyle = full ? '#ffffc2' : '#fff'
    c.fillRect(x + 2, level - 1, w - 4, 3)
    c.fillRect(x - 2, level - 1, 4, 3)
    if (pulse > 0) glint(c, x + w - 3, level, 3 + 7 * pulse, lit)
    if (full) {
      const k = (time * 1.25) % 1
      c.globalAlpha *= Math.sin(k * Math.PI)
      glint(c, x + w - 2, Math.round(y + h - (h - 8) * k), 5, '#fff9a2')
    }
  }
  c.restore()
  lettering(c, x, y + Math.round(h * 0.41), amount, style, color)
}

/** @brief 先应用主题和插件样式，再交给可替换的组件。 */
export function drawGauge(view: BattleView, motion: Motion, theme?: TensionStyle) {
  const { battle, time } = view
  const readout = tensionReadout(battle)
  const style = styles.gauge.resolve(battle.events, { ...theme }, { battle, time, readout })
  const duration = Number.isFinite(style.enter) ? Math.max(0, style.enter!) : 0.32
  const opening = duration ? Math.max(0, Math.min(1, (time - motion.opening) / duration)) : 1
  const amount = motion.pose.tp
  const age = Math.max(0, time - motion.tp.start)
  const front = amount + (motion.tp.from - amount) * Math.max(0, 1 - age / 0.13) ** 2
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
  layers.gauge.draw(battle.events, gauge, () => paintTension(gauge))
}
