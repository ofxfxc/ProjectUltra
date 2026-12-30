/** @file 背景与前景共用同一套独立视差。移动时保持地图碰撞、相机目标与拾取坐标系不变。 */
import type { Parallax } from '../../../kit/index.ts'
import type { Piece } from '../pieces.ts'
import { integer, object } from '../schema.ts'

export const scrollLimits = {
  x: [-400, 400],
  y: [-400, 400],
  driftX: [-768, 768],
  driftY: [-432, 432],
  width: [0, 2048],
  height: [0, 2048],
  turn: [-8192, 8192],
  tilt: [-864, 864],
} as const
export type Scroll = Record<keyof typeof scrollLimits, number>
export const scrollKeys = Object.keys(scrollLimits) as (keyof Scroll)[]
export function freshScroll(): Scroll {
  return { x: 25, y: 10, driftX: 0, driftY: 0, width: 0, height: 0, turn: 0, tilt: 0 }
}
export function readScroll(value: unknown, path: string) {
  const map = object(value, path)
  const scroll = freshScroll()
  for (const k of scrollKeys) scroll[k] = integer(map[k], scrollLimits[k], path + '.' + k)
  return scroll
}
/** @brief 改为交互对象、阻挡物或随身挂件时，保留参数并恢复正常空间位置。 */
export const freeLayer = (p: Piece) => p.act === 'idle' && !p.solid && !p.pin
export function scrolling(p: Piece): Parallax | undefined {
  const s = p.scroll
  if (!s || !freeLayer(p)) return
  return {
    factor: { x: s.x / 100, y: s.y / 100 },
    velocity: { x: s.driftX, y: s.driftY },
    repeat: { x: s.width, y: s.height },
    turn: s.turn,
    tilt: s.tilt,
    front: p.plane === 'front',
  }
}
