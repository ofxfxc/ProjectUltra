/** @file 统一缩放的三维物件变换。供局部关节、世界坐标、拾取点和相机目标共用。 */
import type { Point3, Position3 } from './projection.ts'

/** @brief 围绕 pivot 缩放并依次绕本地 x、y、z 轴旋转，最后平移。角度为弧度。 */
export interface Pose3 {
  x?: number
  y?: number
  z?: number
  rotation?: Partial<Point3>
  pivot?: Position3
  scale?: number
}

const zero = { x: 0, y: 0, z: 0 }
const valid = (p: Point3) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)
const point = (): Point3 => ({ x: 0, y: 0, z: 0 })

/** @brief 不可变的局部到世界变换。子物件继承父物件的平移、朝向与统一缩放。 */
export class Transform3 {
  readonly scale: number
  private readonly offset: Point3
  private readonly a: Point3
  private readonly b: Point3
  private readonly c: Point3

  constructor(pose: Pose3 = {}, parent?: Transform3) {
    const { x = 0, y = 0, z = 0, scale = 1, rotation = {}, pivot = zero } = pose
    const { x: i = 0, y: j = 0, z: k = 0 } = rotation
    const { x: u, y: v, z: w = 0 } = pivot
    this.scale = scale * (parent?.scale ?? 1)
    if (
      ![x, y, z, i, j, k, u, v, w, this.scale].every(Number.isFinite) ||
      this.scale <= 0 ||
      !Number.isFinite(1 / this.scale)
    )
      throw new RangeError('物件需要有限坐标、弧度和可逆的正缩放')
    const sx = Math.sin(i),
      cx = Math.cos(i),
      sy = Math.sin(j),
      cy = Math.cos(j),
      sz = Math.sin(k),
      cz = Math.cos(k)
    const a = { x: cy * cz, y: cy * sz, z: -sy }
    const b = { x: sx * sy * cz - cx * sz, y: sx * sy * sz + cx * cz, z: sx * cy }
    const c = { x: cx * sy * cz + sx * sz, y: cx * sy * sz - sx * cz, z: cx * cy }
    const origin = {
      x: x + u - scale * (a.x * u + b.x * v + c.x * w),
      y: y + v - scale * (a.y * u + b.y * v + c.y * w),
      z: z + w - scale * (a.z * u + b.z * v + c.z * w),
    }
    this.a = parent ? parent.rotate(a) : a
    this.b = parent ? parent.rotate(b) : b
    this.c = parent ? parent.rotate(c) : c
    this.offset = parent ? parent.apply(origin) : origin
    if (!valid(this.offset)) throw new RangeError('物件位置溢出')
    Object.freeze(this.a)
    Object.freeze(this.b)
    Object.freeze(this.c)
    Object.freeze(this.offset)
    Object.freeze(this)
  }

  /** @brief 挂接一个局部姿势，不会改变原变换。 */
  child(pose: Pose3) {
    return new Transform3(pose, this)
  }
  /** @brief 只旋转方向。忽略平移与缩放，可用于法线。 */
  rotate(p: Position3, out: Point3 = point()) {
    const { x, y, z = 0 } = p
    const { a, b, c } = this
    out.x = x * a.x + y * b.x + z * c.x
    out.y = x * a.y + y * b.y + z * c.y
    out.z = x * a.z + y * b.z + z * c.z
    return out
  }
  /** @brief 把世界方向旋回局部轴，不改变长度。 */
  unrotate(p: Position3, out: Point3 = point()) {
    const { x, y, z = 0 } = p
    const { a, b, c } = this
    out.x = x * a.x + y * a.y + z * a.z
    out.y = x * b.x + y * b.y + z * b.z
    out.z = x * c.x + y * c.y + z * c.z
    return out
  }
  /** @brief 变换局部点。可传入已有缓冲，也可原地更新。 */
  apply(p: Position3, out: Point3 = point()) {
    this.rotate(p, out)
    out.x = this.offset.x + out.x * this.scale
    out.y = this.offset.y + out.y * this.scale
    out.z = this.offset.z + out.z * this.scale
    return out
  }
  /** @brief 例如把 PixelStage.pick 的世界交点还原到模型空间。 */
  inverse(p: Position3, out: Point3 = point()) {
    out.x = (p.x - this.offset.x) / this.scale
    out.y = (p.y - this.offset.y) / this.scale
    out.z = ((p.z ?? 0) - this.offset.z) / this.scale
    return this.unrotate(out, out)
  }
}
