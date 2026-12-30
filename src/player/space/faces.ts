/** @file 由直接绘制与模型共用的长方体各面顺序、配色和可见性判定。 */
import type { Point3 } from '../../engine/view/projection.ts'
import type { BoxSkin, FaceMaterial, Orientation } from './material.ts'

export interface Surfaces {
  face(points: readonly Point3[], color: FaceMaterial, id?: string, uv?: Orientation): void
}

export function high(min: Point3, size: Point3) {
  if (![size.x, size.y, size.z].every((n) => Number.isFinite(n) && n > 0))
    throw new RangeError('长方体边长必须为正')
  const x = min.x + size.x,
    y = min.y + size.y,
    z = min.z + size.z
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
    throw new RangeError('长方体坐标无效')
  return { x, y, z }
}

// 与近裁剪面相交时保留内侧，避免切开后出现空洞。方向与焦点均在长方体局部坐标系下。
export function visible(lo: Point3, hi: Point3, eye: Point3, focus: Point3, k: number) {
  if (
    k > 0 &&
    k *
      (((eye.x >= 0 ? hi.x : lo.x) - focus.x) * eye.x +
        ((eye.y >= 0 ? hi.y : lo.y) - focus.y) * eye.y +
        ((eye.z >= 0 ? hi.z : lo.z) - focus.z) * eye.z) >=
      31 / 32
  )
    return 63
  let mask = 0
  if (eye.z + k * (focus.z - lo.z) < 0) mask |= 1
  if (eye.y + k * (focus.y - lo.y) < 0) mask |= 2
  if (eye.y + k * (focus.y - hi.y) > 0) mask |= 4
  if (eye.x + k * (focus.x - lo.x) < 0) mask |= 8
  if (eye.x + k * (focus.x - hi.x) > 0) mask |= 16
  if (eye.z + k * (focus.z - hi.z) > 0) mask |= 32
  return mask
}

export function boxFaces(
  sink: Surfaces,
  lo: Point3,
  hi: Point3,
  mask: number,
  colors: BoxSkin | number,
  id?: string,
) {
  const paint = typeof colors === 'number' ? { top: colors } : colors
  const { x, y, z } = lo,
    { x: u, y: v, z: h } = hi
  const a = { x, y, z },
    b = { x: u, y, z },
    c = { x: u, y: v, z },
    d = { x, y: v, z }
  const e = { x, y, z: h },
    f = { x: u, y, z: h },
    g = { x: u, y: v, z: h },
    j = { x, y: v, z: h }
  function side(points: Point3[], fill: FaceMaterial, reverse = false) {
    sink.face(points, fill, id, reverse ? 'turn' : 'flip')
  }
  if (mask & 1) side([a, b, c, d], paint.bottom ?? paint.top)
  if (mask & 2) side([a, b, f, e], paint.back ?? paint.front ?? paint.top, true)
  if (mask & 4) side([d, c, g, j], paint.front ?? paint.top)
  if (mask & 8) side([a, d, j, e], paint.left ?? paint.right ?? paint.top)
  if (mask & 16) side([b, c, g, f], paint.right ?? paint.front ?? paint.top, true)
  if (mask & 32) sink.face([e, f, g, j], paint.top, id)
}
