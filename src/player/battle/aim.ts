/** @file 立绘旁的选敌标记。空间取样使用整段呼吸的包围盒，避免轻微摆动引发左右跳边。 */
import type { EnemyPose, Point, Rect, TargetReadout } from '../../engine/index.ts'
import type { BattleView } from '../layers.ts'

const sides = ['left', 'right', 'top', 'bottom'] as const
type Side = (typeof sides)[number]

/** @brief 每个被选目标可独立改变。位移、间距、摆幅和大小均按战斗画布像素计。 */
export interface AimStyle {
  shape?: 'arrow' | 'chevron' | 'diamond' | 'brackets' | 'hidden'
  side?: Side | 'auto'
  color?: string
  shadow?: string
  size?: number
  gap?: number
  dx?: number
  dy?: number
  pulse?: number
  /** @brief 未选中敌人的不透明度百分数。设为 100 不压暗。 */
  others?: number
  /** @brief 默认把标记限制在舞台内。需要从画面外飞入时可关掉。 */
  contain?: boolean
}

/** @brief x、y 是立绘中心。body 是姿势和缩放后的实际标记参考框，target 与菜单读数同源。 */
export interface AimContext extends BattleView, Point {
  index: number
  pose: EnemyPose
  scale: number
  body: Rect
  target: TargetReadout
}
/** @brief marker 是本帧的图形范围，bounds 包含摆动与描边，可留给字幕避让。 */
export interface AimLayout {
  marker: Rect
  bounds: Rect
  side: Side
}
/** @brief 标记层收到的单帧视图。沿用目标身份与当前立绘坐标，style 已合并各层覆盖。 */
export interface AimView extends AimContext, AimLayout {
  style: Readonly<AimStyle>
}

/** @internal 在样式链里拒绝无效插件输入，出错时沿用上一个有效值。 */
export function validateAim(s: AimStyle) {
  if (
    (s.shape !== undefined &&
      !['arrow', 'chevron', 'diamond', 'brackets', 'hidden'].includes(s.shape)) ||
    (s.side !== undefined && s.side !== 'auto' && !sides.includes(s.side)) ||
    [s.color, s.shadow].some((v) => v !== undefined && (typeof v !== 'string' || !v.trim())) ||
    [s.dx, s.dy].some((v) => v !== undefined && !Number.isFinite(v)) ||
    [s.gap, s.size, s.others, s.pulse].some((v) => v !== undefined && (!Number.isFinite(v) || v < 0)) ||
    (s.others ?? 66) > 100 ||
    (s.contain !== undefined && typeof s.contain !== 'boolean') ||
    s.size === 0
  )
    throw new RangeError('选敌标记的形状、朝向、透明度或尺寸无效')
}
const area = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
function expand(r: Rect, x: number, y = x): Rect {
  return { x: r.x - x, y: r.y - y, w: r.w + 2 * x, h: r.h + 2 * y }
}
function shifted(r: Rect, x: number, y: number): Rect {
  return { ...r, x: r.x + x, y: r.y + y }
}
const stage: Rect = { x: 2, y: 2, w: 764, h: 258 }
const normal: Record<Side, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
}

/**
 * @brief 给自绘组件求贴近目标的一侧和占位。优先留在场内，其次避开队友、TP 和其他立绘。
 * @param body 画布上的角色矩形。
 * @param occupied 除本人外已保留的区域。默认自动选择，指定边时不换边。
 * @param time 演出秒数。运动只影响图形位置，不影响方向的选择。
 */
export function aimLayout(
  body: Rect,
  style: Readonly<AimStyle> = {},
  occupied: readonly Rect[] = [],
  time = 0,
): AimLayout {
  const size = clamp(Math.round(style.size ?? 18), 6, 96)
  const gap = clamp(Math.round(style.gap ?? 12), 0, 384)
  const pulse = clamp(Math.round(style.pulse ?? 3), 0, 64)
  const wave = Math.round(pulse * Math.sin(time * 7))
  const x = body.x + Math.round(style.dx ?? 0),
    y = body.y + Math.round(style.dy ?? 0)
  const { w, h } = body
  if (style.shape === 'brackets') {
    const r = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }
    const inner = Math.max(0, Math.min(pulse, gap))
    const trim = (raw: Rect): Rect => {
      if (style.contain === false) return raw
      const right = stage.x + stage.w - 2,
        bottom = stage.y + stage.h - 2
      const x = clamp(raw.x, stage.x + 2, right - 8),
        y = clamp(raw.y, stage.y + 2, bottom - 8)
      return {
        x,
        y,
        w: clamp(raw.x + raw.w, x + 8, right) - x,
        h: clamp(raw.y + raw.h, y + 8, bottom) - y,
      }
    }
    return {
      marker: trim(expand(r, gap + Math.max(-inner, wave))),
      bounds: expand(trim(expand(r, gap + pulse)), 2),
      side: 'left',
    }
  }
  function candidate(side: Side) {
    const n = normal[side]
    const cx = x + w / 2 + n.x * ((w + size) / 2 + gap)
    const cy = y + h / 2 + n.y * ((h + size) / 2 + gap)
    const base = { x: Math.round(cx - size / 2), y: Math.round(cy - size / 2), w: size, h: size }
    const bounds = expand(base, 2 + pulse * Math.abs(n.x), 2 + pulse * Math.abs(n.y))
    return { side, marker: shifted(base, -n.x * wave, -n.y * wave), bounds }
  }
  const fixed = style.side && style.side !== 'auto' ? style.side : undefined
  const score = ({ bounds: r }: AimLayout) => {
    let value = (r.w * r.h - area(r, stage)) * 4
    for (const other of occupied) value += area(other, r)
    return value
  }
  let pick = candidate(fixed ?? 'left'),
    best = fixed ? 0 : score(pick)
  for (let i = 1; i < sides.length && best > 0; i++) {
    const next = candidate(sides[i]),
      penalty = score(next)
    if (penalty < best) {
      pick = next
      best = penalty
    }
  }
  // 顶部和底部站位可能只留几像素。整体平移包围盒，不改变作者指定的朝向。
  if (style.contain === false) return pick
  const r = pick.bounds
  const dx = clamp(r.x, stage.x, stage.x + stage.w - r.w) - r.x
  const dy = clamp(r.y, stage.y, stage.y + stage.h - r.h) - r.y
  return dx || dy
    ? { side: pick.side, marker: shifted(pick.marker, dx, dy), bounds: shifted(r, dx, dy) }
    : pick
}

const symbols = {
  arrow: ['##....', '####..', '######', '######', '####..', '##....'],
  chevron: [
    '##....',
    '.##...',
    '..##..',
    '...##.',
    '....##',
    '....##',
    '...##.',
    '..##..',
    '.##...',
    '##....',
  ],
  diamond: [
    '...##...',
    '..####..',
    '.##..##.',
    '##....##',
    '##....##',
    '.##..##.',
    '..####..',
    '...##...',
  ],
}

/** @brief 在自定义图层中单独复用默认标记。角标不会在敌人身体中央填色。 */
export function paintAim({ c, marker: r, side, style }: Readonly<AimView>) {
  const shape = style.shape ?? 'arrow'
  if (shape === 'hidden') return
  const size = clamp(Math.round(style.size ?? 18), 6, 96)
  const shadow = style.shadow ?? '#160813',
    color = style.color ?? '#ffdf29'
  if (shape === 'brackets') {
    const n = Math.min(size, Math.floor(Math.min(r.w, r.h) / 2))
    const d = Math.min(n, clamp(Math.round(n / 5), 1, 6))
    for (const [ink, pad] of [
      [shadow, 2],
      [color, 0],
    ] as const) {
      c.fillStyle = ink
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          c.fillRect(r.x + i * (r.w - n) - pad, r.y + j * (r.h - d) - pad, n + pad * 2, d + pad * 2)
          c.fillRect(r.x + i * (r.w - d) - pad, r.y + j * (r.h - n) - pad, d + pad * 2, n + pad * 2)
        }
    }
    return
  }
  const glyph = symbols[shape]
  const n = normal[side]
  const cols = glyph[0].length
  c.save()
  try {
    // 90° 的整数矩阵避免旋转插值模糊；左右、上下共用同一幅像素图。
    c.transform(
      -n.x,
      -n.y,
      n.y,
      -n.x,
      r.x + (n.x > 0 || n.y < 0 ? r.w : 0),
      r.y + (n.y > 0 || n.x > 0 ? r.h : 0),
    )
    for (const [ink, pad] of [
      [shadow, 1],
      [color, 0],
    ] as const) {
      c.fillStyle = ink
      for (let y = 0; y < glyph.length; y++) {
        const top = Math.round((y * size) / glyph.length),
          h = Math.round(((y + 1) * size) / glyph.length) - top
        if (!h) continue
        for (let x = 0; x < cols; x++) {
          if (glyph[y][x] !== '#') continue
          const left = Math.round((x * size) / cols)
          while (x + 1 < cols && glyph[y][x + 1] === '#') x++
          const width = Math.round(((x + 1) * size) / cols) - left
          if (width > 0) c.fillRect(left - pad, top - pad, width + pad * 2, h + pad * 2)
        }
      }
    }
  } finally {
    c.restore()
  }
}
