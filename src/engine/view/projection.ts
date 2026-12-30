/** @file 正交与透视相机。世界坐标 x 向右、y 向下、z 离开地图平面。角度为弧度。 */
import type { Point, Rect } from '../world/model.ts'

/** @brief 世界空间的三维点。 */
export interface Point3 extends Point {
  z: number
}
/** @brief 省略 z 的地图坐标位于地面。 */
export type Position3 = Point & { z?: number }

/** @brief 焦点 (x,y,z) 投到屏幕 (cx,cy)。perspective 是观察距离的倒数，0 为正交，1/800 表示 800 像素。 */
export type CameraPose = Point3 & {
  cx: number
  cy: number
  yaw: number
  tilt: number
  roll: number
  zoom: number
  perspective: number
}

/** @brief 屏幕点。depth 越大越靠近观察者，scale 是该深度下的每单位像素数。 */
export interface Projected extends Point {
  depth: number
  scale: number
}

/** @brief 过焦平面的拾取射线。dir 指向相机，沿射线的参数是有符号的 depth。 */
export interface PickRay {
  origin: Point3
  dir: Point3
}

/** @brief 768 × 432 等比平面视图，原地图世界坐标与屏幕像素一一对应。 */
export const flatView: Readonly<CameraPose> = Object.freeze({
  x: 384,
  y: 216,
  z: 0,
  cx: 384,
  cy: 216,
  yaw: 0,
  tilt: 0,
  roll: 0,
  zoom: 1,
  perspective: 0,
})
export const poseFields = Object.keys(flatView) as (keyof CameraPose)[]

export function validatePose(value: CameraPose) {
  if (
    !value ||
    !poseFields.every((k) => Number.isFinite(value[k])) ||
    value.zoom <= 0 ||
    value.perspective < 0
  )
    throw new RangeError('相机需要有限坐标、正缩放与非负透视系数')
}

function dot(v: Point3, x: number, y: number, z: number) {
  return x * v.x + y * v.y + z * v.z
}
/** @internal 近面限制透视放大倍数。裁切、拾取和采样共用。 */
export const projectionLimit = 32
const margin = 1 / projectionLimit
const mix = (a: Point3, b: Point3, t: number): Point3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
})
function clip(points: Point3[], distance: (p: Point3) => number) {
  if (!points.length) return points
  const result: Point3[] = []
  let a = points[points.length - 1],
    da = distance(a)
  for (const b of points) {
    const db = distance(b)
    if (da < 0 !== db < 0) result.push(mix(a, b, da / (da - db)))
    if (db >= 0) result.push(b)
    a = b
    da = db
  }
  return result
}

/** @brief 可供渲染、输入和无图形环境共同使用的不可变相机快照。 */
export class Projection {
  readonly pose: Readonly<CameraPose>
  private readonly right: Point3
  private readonly down: Point3
  private readonly normal: Point3
  constructor(options: Partial<CameraPose> = {}) {
    this.pose = Object.freeze({ ...flatView, ...options })
    validatePose(this.pose)
    const { yaw, tilt, roll } = this.pose
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      ct = Math.cos(tilt),
      st = Math.sin(tilt),
      cr = Math.cos(roll),
      sr = Math.sin(roll)
    this.right = { x: c * cr + s * ct * sr, y: s * cr - c * ct * sr, z: st * sr }
    this.down = { x: c * sr - s * ct * cr, y: s * sr + c * ct * cr, z: -st * cr }
    this.normal = { x: -s * st, y: c * st, z: ct }
  }

  /** @brief 从世界坐标换到相机的右、下、前基底，尚未做透视除法。 */
  local(p: Position3): Point3 {
    const x = p.x - this.pose.x,
      y = p.y - this.pose.y,
      z = (p.z ?? 0) - this.pose.z
    return { x: dot(this.right, x, y, z), y: dot(this.down, x, y, z), z: dot(this.normal, x, y, z) }
  }

  private screen(p: Point3): Projected {
    const { cx, cy, zoom, perspective } = this.pose
    const scale = zoom / (1 - perspective * p.z)
    return { x: cx + p.x * scale, y: cy + p.y * scale, depth: p.z, scale }
  }

  /** @brief 近裁剪面之后的点不可投影。屏幕之外但在镜头前的点仍返回坐标。 */
  project(p: Position3): Projected | undefined {
    const out = { x: 0, y: 0, depth: 0, scale: 0 }
    return this.projectInto(p, out) ? out : undefined
  }

  /** @brief 将投影写入可复用的结果槽。点无效或在近面之后时返回 false，保留槽内原值。 */
  projectInto(p: Position3, out: Projected): boolean {
    const pose = this.pose
    const x = p.x - pose.x,
      y = p.y - pose.y,
      z = (p.z ?? 0) - pose.z
    const depth = dot(this.normal, x, y, z)
    const div = 1 - pose.perspective * depth
    if (!Number.isFinite(depth) || !Number.isFinite(div) || div < margin) return false
    const scale = pose.zoom / div
    const u = pose.cx + dot(this.right, x, y, z) * scale,
      v = pose.cy + dot(this.down, x, y, z) * scale
    if (!Number.isFinite(u) || !Number.isFinite(v) || !Number.isFinite(scale)) return false
    out.x = u
    out.y = v
    out.scale = scale
    out.depth = depth
    return true
  }

  /** @brief 对凸多边形先裁近面再裁视口。跨过相机的面不会反转或出现无穷坐标。 */
  polygon(vertices: readonly Position3[], viewport?: Rect): Projected[] {
    if (vertices.length < 3) return []
    const { cx, cy, perspective: k, zoom } = this.pose
    let points = vertices.map((v) => this.local(v))
    if (!points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)))
      return []
    if (k) points = clip(points, (p) => 1 - p.z * k - margin)
    if (viewport) {
      const { x, y, w, h } = viewport
      if (!(w > 0 && h > 0)) return []
      points = clip(points, (p) => p.x * zoom + (cx - x) * (1 - p.z * k))
      points = clip(points, (p) => -p.x * zoom + (x + w - cx) * (1 - p.z * k))
      points = clip(points, (p) => p.y * zoom + (cy - y) * (1 - p.z * k))
      points = clip(points, (p) => -p.y * zoom + (y + h - cy) * (1 - p.z * k))
    }
    return points.length < 3 ? [] : points.map((v) => this.screen(v))
  }

  /**
   * @brief 把摇杆或按键的屏幕方向换成地表方向，保留世界速度。
   * @details 在角色脚底计算透视投影的局部斜率。平面侧向退化或角色在近面之后时返回 undefined。
   */
  groundDirection(at: Position3, input: Point): Point | undefined {
    const here = this.project(at)
    if (!here || ![input.x, input.y].every(Number.isFinite)) return
    const { cx, cy, zoom, perspective } = this.pose
    const h = ((here.x - cx) * perspective) / zoom,
      v = ((here.y - cy) * perspective) / zoom
    const a = this.right.x + h * this.normal.x,
      b = this.right.y + h * this.normal.y
    const c = this.down.x + v * this.normal.x,
      d = this.down.y + v * this.normal.y
    const determinant = a * d - b * c
    if (!Number.isFinite(determinant) || Math.abs(determinant) < 1e-10) return
    const speed = Math.hypot(input.x, input.y)
    if (!speed) return { x: 0, y: 0 }
    const x = d * input.x - b * input.y,
      y = a * input.y - c * input.x
    const scale = (Math.sign(determinant) * speed) / Math.hypot(x, y)
    return Number.isFinite(x * scale) && Number.isFinite(y * scale)
      ? { x: x * scale, y: y * scale }
      : undefined
  }

  /** @brief 产生可与任意三维物体相交的射线。正交相机的所有射线平行。 */
  ray(pixel: Point): PickRay {
    const { cx, cy, zoom, perspective: k } = this.pose
    const u = (pixel.x - cx) / zoom,
      v = (pixel.y - cy) / zoom
    const origin: Point3 = { x: 0, y: 0, z: 0 },
      dir: Point3 = { ...origin }
    for (const key of ['x', 'y', 'z'] as const) {
      const offset = u * this.right[key] + v * this.down[key]
      origin[key] = this.pose[key] + offset
      dir[key] = this.normal[key] - k * offset
    }
    return { origin, dir }
  }

  /** @brief 逆投影到固定坐标平面。默认取地板 z=0，侧视可用 y 或 x。平行、背后与不可见位置返回 undefined。 */
  unproject(pixel: Point, axis: keyof Point3 = 'z', value = 0): Point3 | undefined {
    const { origin: o, dir: d } = this.ray(pixel)
    if (Math.abs(d[axis]) < 1e-10) return
    const t = (value - o[axis]) / d[axis]
    if (!Number.isFinite(t) || 1 - t * this.pose.perspective < margin) return
    return { x: o.x + t * d.x, y: o.y + t * d.y, z: o.z + t * d.z }
  }
}
