/** @file 队员生命读数。数字和上限独立着色，换字体或超长数字时优先保留完整当前值。 */
import { fitLabel, label, limit } from '../typography.ts'
import type { Ink } from '../paint.ts'
import type { PartyCardStyle, PartyCardView } from './cards.ts'

/** @brief 同一套测量供画布、皮肤和无障碍层取值。过长时依次退回当前值和百分比，永不输出带省略号的数值。 */
export function lifeText(
  c: Ink,
  hp: number,
  maxHp: number,
  width: number,
  style: PartyCardStyle = {},
  compact = false,
) {
  const mode = style.numbers ?? 'fraction'
  if (mode === 'hidden') return
  const size = limit(style.hpSize, compact ? 16 : 19, 12, compact ? 17 : 22)
  const current = String(hp)
  const percent = hp <= 0 ? 0 : hp >= maxHp ? 100 : Math.max(1, Math.floor((100 * hp) / maxHp))
  const candidates: [string, string][] = []
  if (mode === 'fraction') {
    if (!compact) candidates.push([current, ' / ' + maxHp])
    candidates.push([current, '/' + maxHp])
  }
  if (mode !== 'percent') candidates.push([current, ''])
  candidates.push([percent + '%', ''])
  for (const [value, suffix] of candidates) {
    const text = value + suffix
    const fit = fitLabel(c, text, width, size, 12, style.font)
    if (fit.value === text) return { ...fit, current: value, suffix }
  }
}

function digits(v: PartyCardView) {
  const {
    c,
    style: s,
    numbers: n,
    compact,
    bar,
    pose: { hp },
    maxHp,
    color,
  } = v
  const text = lifeText(c, hp, maxHp, n.w, s, compact)
  if (!text) return
  const ink = s.ink ?? '#ffffff'
  const low = hp * 100 <= maxHp * (s.lowAt ?? 25)
  const tint = hp === 0 ? (s.down ?? '#ff526b') : low ? (s.low ?? '#fff200') : ink
  const y = n.y + Math.floor(n.h / 2)
  const right = n.x + n.w
  const suffix = text.suffix
    ? label(c, text.suffix, right, y, n.w, text.size, ink, s.font, 'right').width
    : 0
  label(c, text.current, right - suffix, y, n.w, text.size, tint, s.font, 'right')
  const tag = s.hpLabel ?? 'HP'
  if (!tag) return
  if (!compact) label(c, tag, bar.x - 4, bar.y + bar.h / 2, 20, 14, color, s.font, 'right')
  else if (n.w - text.width >= 25) label(c, tag, n.x, y, n.w - text.width - 4, 13, color, s.font)
}

/** @brief 绘制当前生命、延迟伤害、剩余护盾和数值。盾用独立的上沿，宽度相对于最大生命，溢出不越界。 */
export function paintPartyLife(v: PartyCardView) {
  const { c, bar, style: s, pose, maxHp, shield, trail, color, hit } = v
  const { x, y, w, h } = bar
  const length = (n: number) => (n <= 0 ? 0 : Math.max(1, Math.min(w, Math.round((w * n) / maxHp))))
  c.fillStyle = s.empty ?? '#772348'
  c.fillRect(x, y, w, h)
  if (trail > pose.hp) {
    c.fillStyle = hit ? '#fffff5' : '#ff9158'
    c.fillRect(x, y, length(trail), h)
  }
  c.fillStyle = hit ? '#fff' : (s.fill ?? color)
  c.fillRect(x, y, length(pose.hp), h)
  const parts = limit(s.segments, 1, 1, Math.min(32, Math.floor(w / 4)))
  if (parts > 1) {
    c.fillStyle = s.background ?? '#000'
    for (let i = 1; i < parts; i++) c.fillRect(x + Math.round((w * i) / parts), y, 1, h)
  }
  if (shield > 0) {
    const n = length(shield)
    c.fillStyle = '#151431'
    c.fillRect(x, y - 2, n, 3)
    c.fillStyle = s.shield ?? '#bafcff'
    c.fillRect(x, y - 2, n, 2)
  }
  digits(v)
}
