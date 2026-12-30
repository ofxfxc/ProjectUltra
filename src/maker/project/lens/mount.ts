/** @file 场景物件的可选空间摆放。转轴在原图中可任意偏移。 */
import type { Projection } from '../../../engine/index.ts'
import { integer, object } from '../schema.ts'

export const panelLimits = {
  x: [-768, 768],
  y: [-432, 432],
  pitch: [-90, 90],
  yaw: [-180, 180],
} as const
export const liftLimits = [0, 432] as const
export type Fold = Record<keyof typeof panelLimits, number>
export const hingeKeys = Object.keys(panelLimits) as (keyof Fold)[]
export function frontWall(): Fold {
  return { x: 0, y: 0, pitch: 84, yaw: 0 }
}
export function readFold(raw: unknown, at: string): Fold {
  const o = object(raw, at)
  const out = frontWall()
  for (const k of hingeKeys) out[k] = integer(o[k], panelLimits[k], at + '.' + k)
  return out
}

/** @brief 在顶视图保持原画位置。在倾斜镜头里逐渐立起，60 度后完全展开。 */
export function unfolding(camera: Projection) {
  return Math.min(1, (Math.abs(camera.pose.tilt) * 3) / Math.PI)
}
export function mounted(fold: Fold, amount: number) {
  const radians = (amount * Math.PI) / 180
  return { dx: fold.x, dy: fold.y, pitch: fold.pitch * radians, yaw: fold.yaw * radians }
}

import type { Point } from '../../../engine/index.ts'
import { foldPanel } from '../../../kit/index.ts'
import type { Piece } from '../pieces.ts'

/** @brief 标签与对白跟随物件的视觉锚点。投影不会改变交互半径和持久坐标。 */
export function anchorMap(pieces: readonly Piece[]) {
  const source = new Map(pieces.map((p) => [p.id, p]))
  return (camera: Projection) => (at: Point) => {
    if (!('id' in at) || typeof at.id !== 'string') return camera.project(at)
    const p = source.get(at.id)
    if (!p || (!p.fold && !p.lift)) return camera.project(at)
    const amount = unfolding(camera)
    const point = { x: at.x, y: at.y, z: (p.lift ?? 0) * amount }
    if (!p.fold) return camera.project(point)
    return camera.project(foldPanel(point, { x: at.x, y: at.y, w: 1, h: 1 }, mounted(p.fold, amount)).at)
  }
}
