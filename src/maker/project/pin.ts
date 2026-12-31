/** @file 物件挂接的纯数据。位移相对于拥有者的脚底，换房间时不复用旧实例。 */
import { actorForSeat, actorIndex, extraActors } from './crew/model.ts'
import { object, valid, integer } from './schema.ts'
import type { Piece } from './pieces.ts'
export const anchors = ['leader', 'ally', 'guide', 'stray'] as const
/** @brief 首两位以 leader 和 ally 发布，其他成员共用稳定的队伍位置引用。 */
export const anchorForSeat = (index: number) =>
  index === 0 ? 'leader' : index === 1 ? 'ally' : actorForSeat(index)
export const anchorIndex = (key: string) => (key === 'leader' ? 0 : key === 'ally' ? 1 : actorIndex(key))
export const pinLimits = {
  dx: [-768, 768],
  dy: [-432, 432],
  bob: [0, 96],
  period: [120, 30000],
  angle: [-180, 180],
} as const

/** @brief 对非交互布景可以另指定人物或静态物件作为锚点。 */
export interface Pin {
  to: string
  dx: number
  dy: number
  bob: number
  period: number
  angle: number
  across: boolean
  behind: boolean
  turn: boolean
}
/** @brief 正方向为右。turn 使朝左时随角色翻转，同时镜像水平偏移。 */
export function defaultPin(to: string): Pin {
  return { to, dx: 0, dy: -42, bob: 0, period: 1400, angle: 0, across: false, behind: true, turn: false }
}
export function readPin(value: unknown, path: string): Pin {
  const b = object(value, path)
  const { to } = b
  valid(
    typeof to === 'string' &&
      ([...anchors, ...extraActors].some((a) => a === to) || /^prop-[a-z0-9]{1,24}$/.test(to)),
    path + '.to',
  )
  const number = (key: keyof typeof pinLimits) => integer(b[key], pinLimits[key], path + '.' + key)
  const flag = (key: 'behind' | 'turn' | 'across') => {
    const v = b[key]
    valid(typeof v === 'boolean', path + '.' + key)
    return v
  }
  const across = flag('across')
  valid(!across || !to.startsWith('prop-'), path + '.across')
  return {
    to,
    dx: number('dx'),
    dy: number('dy'),
    bob: number('bob'),
    period: number('period'),
    angle: number('angle'),
    across,
    behind: flag('behind'),
    turn: flag('turn'),
  }
}
export const pinned = (p: Piece) => (p.act === 'idle' ? p.pin : undefined)
/** @brief 不支持将挂件再挂到另一个挂件上。避免形成无法显示的循环引用。 */
export function pinChecks(pieces: readonly Piece[]) {
  for (const p of pieces) {
    const link = pinned(p)
    if (!link) continue
    if (link.to.startsWith('prop-'))
      valid(
        pieces.some((other) => other.id === link.to && !pinned(other)),
        p.id + '.pin.to',
      )
  }
}
