/** @file 局部动画共用脚底坐标系。图像变换与地图物理、寻路、互动区互不干扰。 */
import type { Rect } from '../../engine/index.ts'
import { actorMarkBox, type ActorMark } from './marks.ts'

/** @brief 围绕相对脚底的轴心缩放、顺时针旋转，再平移。角度为弧度，偏移为地图像素。 */
export interface LocalPose {
  dx?: number
  dy?: number
  pivotX?: number
  pivotY?: number
  scaleX?: number
  scaleY?: number
  angle?: number
}
/** @brief 单个地图角色或道具的局部变换和标记。作用于绘制，不改动占地或交互位置。 */
export interface FieldEffects {
  pose?: Readonly<LocalPose>
  /** @brief 一个角色可以同时显示多种图形，也可以只播放动作。 */
  marks?: readonly Readonly<ActorMark>[]
}

export function validateFieldEffects({ pose, marks }: FieldEffects) {
  if (pose !== undefined) {
    if (!pose || typeof pose !== 'object' || Array.isArray(pose)) throw TypeError('actor.pose')
    for (const value of [
      pose.dx,
      pose.dy,
      pose.pivotX,
      pose.pivotY,
      pose.scaleX,
      pose.scaleY,
      pose.angle,
    ]) {
      if (value !== undefined && (!Number.isFinite(value) || Math.abs(value) > 1000000))
        throw RangeError('actor.pose')
    }
  }
  if (marks === undefined) return
  if (!Array.isArray(marks)) throw TypeError('actor.marks')
  for (const m of marks) {
    if (
      !m ||
      typeof m.id !== 'string' ||
      !m.id ||
      (m.color !== undefined && typeof m.color !== 'string')
    )
      throw TypeError('actor.mark')
    for (const n of [m.progress, m.alpha])
      if (n !== undefined && (!Number.isFinite(n) || n < 0 || n > 1))
        throw RangeError('actor.mark.progress')
    for (const n of [m.x, m.y])
      if (n !== undefined && !Number.isFinite(n)) throw RangeError('actor.mark.position')
    for (const n of [m.width, m.height])
      if (n !== undefined && (!Number.isFinite(n) || n <= 0)) throw RangeError('actor.mark.size')
  }
}

/** @brief 画布与画幅计算共用同一个仿射变换。默认围绕脚底，透视投影前可由作者单独更改轴心。 */
export function localMatrix(
  pose: Readonly<LocalPose>,
  x = 0,
  y = 0,
): [number, number, number, number, number, number] {
  const u = x + (pose.pivotX ?? 0),
    v = y + (pose.pivotY ?? 0)
  const sx = pose.scaleX ?? 1,
    sy = pose.scaleY ?? 1
  const cos = Math.cos(pose.angle ?? 0),
    sin = Math.sin(pose.angle ?? 0)
  const a = cos * sx,
    b = sin * sx,
    c = -sin * sy,
    d = cos * sy
  return [a, b, c, d, u - u * a - v * c + (pose.dx ?? 0), v - u * b - v * d + (pose.dy ?? 0)]
}

/** @brief 只为当前正在演出的对象扩展投影裁片。原点、脚底深度与其他角色的缓存保持不变。 */
export function actorBounds(box: Rect, { pose, marks }: FieldEffects): Rect {
  if (!pose && !marks?.length) return box
  let x0 = box.x,
    y0 = box.y,
    x1 = x0 + box.w,
    y1 = y0 + box.h
  function include(x: number, y: number) {
    x0 = Math.min(x0, Math.floor(x))
    x1 = Math.max(x1, Math.ceil(x))
    y0 = Math.min(y0, Math.floor(y))
    y1 = Math.max(y1, Math.ceil(y))
  }
  if (pose) {
    const [a, b, c, d, e, f] = localMatrix(pose)
    for (const x of [box.x, box.x + box.w])
      for (const y of [box.y, box.y + box.h]) include(a * x + c * y + e, b * x + d * y + f)
  }
  if (marks)
    for (const m of marks) {
      const r = actorMarkBox(m, pose?.dx ?? 0, pose?.dy ?? 0)
      include(r.x - 1, r.y - 1)
      include(r.x + r.w + 1, r.y + r.h + 1)
    }
  // 单张动态裁片最多占满逻辑画布。超出的部分先保证脚底附近原有图像。
  if (x1 - x0 > 768) x0 = Math.max(x0, box.x + box.w - 768)
  if (y1 - y0 > 432) y0 = Math.max(y0, box.y + box.h - 432)
  return { x: x0, y: y0, w: Math.min(768, x1 - x0), h: Math.min(432, y1 - y0) }
}
