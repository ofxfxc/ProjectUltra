/** @file 队伍状态卡的样式、稳定身份与像素布局。面板与按钮共用 partyBand，切换装饰不会改变判定。 */
import type { Command, HeroPose, Rect } from '../../engine/index.ts'
import type { BattleView } from '../layers.ts'
import { limit } from '../typography.ts'

/** @brief 每张队员卡可单独设定外观。字号和尺寸以逻辑像素计，低血量阈值为 0 至 100。 */
export interface PartyCardStyle {
  /** @brief native 在至少 160 像素宽时显示，always 在最窄六人卡上也留出头像。 */
  portrait?: 'native' | 'hidden' | 'always'
  numbers?: 'fraction' | 'hp' | 'percent' | 'hidden'
  status?: 'cycle' | 'first' | 'hidden'
  /** @brief 两个效果轮换显示之间的秒数。 */
  seconds?: number
  /** @brief 每段之间留一个像素。设为 1 使用连续条。 */
  segments?: number
  barHeight?: number
  barWidth?: number
  lowAt?: number
  nameSize?: number
  statusSize?: number
  hpSize?: number
  font?: string
  background?: string
  /** @brief 默认沿用队员颜色，可单独设置血条与盾条。 */
  color?: string
  fill?: string
  empty?: string
  shield?: string
  ink?: string
  low?: string
  down?: string
  hpLabel?: string
}

/** @brief 原阵列下标 index 与当前分页 first 在成员离场与翻页时仍和指令层对齐。 */
export interface PartyCardBand {
  x: number
  w: number
  index: number
  first: number
}

/** @brief pose 是该帧正在演出的值，可能落后于 combat 的结算结果。trail 是带延迟的生命槽位置。 */
export interface PartyCardContext extends BattleView, PartyCardBand {
  unit: string
  name: string
  active: boolean
  picking: boolean
  marked: boolean
  hit: boolean
  plan?: Command['kind']
  accent: string
  pose: Readonly<HeroPose>
  maxHp: number
  shield: number
  trail: number
}

/** @brief numbers 和 bar 是血量读数和槽的实际范围。文字区与头像互相独立。 */
export interface PartyCardLayout {
  panel: Rect
  portrait?: Rect
  title: Rect
  numbers: Rect
  bar: Rect
  compact: boolean
}

/** @brief 可由 layers.card、layers.life 或自定义画笔消费的完整快照。drawPortrait 会沿用精灵扩展层。 */
export interface PartyCardView extends PartyCardContext, PartyCardLayout {
  style: Readonly<PartyCardStyle>
  color: string
  drawPortrait: (area: Rect) => void
}

/** @internal 拒绝无效插件补丁。落笔时还会按真实卡宽限制尺寸。 */
export function validateCard(s: PartyCardStyle) {
  if (
    (s.portrait !== undefined && !['native', 'hidden', 'always'].includes(s.portrait)) ||
    (s.numbers !== undefined && !['fraction', 'hp', 'percent', 'hidden'].includes(s.numbers)) ||
    (s.status !== undefined && !['cycle', 'first', 'hidden'].includes(s.status)) ||
    [s.seconds, s.segments, s.barHeight, s.barWidth, s.nameSize, s.statusSize, s.hpSize].some(
      (n) => n !== undefined && (!Number.isFinite(n) || n <= 0),
    ) ||
    (s.segments !== undefined && (!Number.isInteger(s.segments) || s.segments > 32)) ||
    (s.lowAt !== undefined && (!Number.isFinite(s.lowAt) || s.lowAt < 0 || s.lowAt > 100)) ||
    (s.hpLabel !== undefined && typeof s.hpLabel !== 'string') ||
    [s.font, s.background, s.color, s.fill, s.empty, s.shield, s.ink, s.low, s.down].some(
      (v) => v !== undefined && (typeof v !== 'string' || !v.trim()),
    )
  )
    throw new RangeError('队员卡的字号、血条、颜色或读数设置无效')
}

/** @brief 以当前页的真实卡宽计算排版。四人保留头像，窄卡生命数字独占一行。 */
export function partyCardLayout(
  { x, w, picking, active }: Pick<PartyCardContext, 'x' | 'w' | 'picking' | 'active'>,
  s: PartyCardStyle = {},
): PartyCardLayout {
  const y = picking ? 237 : active ? 263 : 271
  const panel = { x, y, w, h: 326 - y }
  const mid = picking ? y + 26 : y + Math.floor(panel.h / 2) + 2
  const compact = w < 224
  const right = x + w - (compact ? 9 : 13)
  if (compact) {
    const face = s.portrait === 'always' || (w >= 160 && s.portrait !== 'hidden')
    const portrait = face ? { x: x + 5, y: mid - 21, w: w < 140 ? 40 : 46, h: 42 } : undefined
    const left = portrait ? portrait.x + portrait.w + 5 : x + 9,
      width = right - left
    const h = limit(s.barHeight, 6, 3, 7)
    return {
      compact,
      panel,
      portrait,
      title: { x: left, y: mid - 24, w: width, h: 19 },
      numbers: { x: left, y: mid - 5, w: width, h: 18 },
      bar: { x: left, y: mid + 14, w: width, h },
    }
  }
  const portrait = s.portrait === 'hidden' ? undefined : { x: x + 6, y: mid - 21, w: 49, h: 42 }
  const left = x + (portrait ? 61 : 12)
  const width = limit(s.barWidth, w <= 256 ? 88 : 108, 64, Math.min(212, right - left - 78))
  const h = limit(s.barHeight, 10, 4, 14)
  const start = right - width
  const label = s.hpLabel === '' ? 0 : 24
  const bar = { x: start, y: mid + 5, w: width, h }
  return {
    panel,
    portrait,
    compact,
    bar,
    title: { x: left, y: mid - 20, w: start - label - left - 5, h: 40 },
    numbers: { x: start - label, y: mid - 19, w: width + label, h: 23 },
  }
}
