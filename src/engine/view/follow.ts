/** @file 固定逻辑步长的跟随焦点。与镜头姿态、画布、地图和输入设备独立。 */
import type { Position3, Point3 } from './projection.ts'

const axes = ['x', 'y', 'z'] as const
type Axis = (typeof axes)[number]
type Range = readonly [number, number]
/** @brief 设置跟拍余量、平滑时间和各轴边界。距离使用世界坐标，时间使用秒。 */
export interface FollowOptions {
  /** @brief 每个轴允许停留的半宽。目标仍在范围内时，理想焦点不动。 */
  margin?: Partial<Point3>
  /** @brief 平滑追赶剩余距离的一半所需秒数。默认 0 表示立即就位。 */
  halfLife?: number
  /** @brief 限制焦点坐标而非可见范围。可只限制某一个轴，或固定该轴。 */
  limits?: Partial<Record<Axis, Range>>
}

const cap = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
function positive(n: number) {
  if (!Number.isFinite(n) || n < 0) throw RangeError('跟随边距、时间和步长必须非负且有限')
  return n
}
function axisLimits(input?: Range): Range {
  if (input === undefined) return [-Number.MAX_VALUE, Number.MAX_VALUE]
  if (
    !Array.isArray(input) ||
    input.length !== 2 ||
    !input.every(Number.isFinite) ||
    input[1] < input[0]
  )
    throw RangeError('跟随焦点的坐标范围无效')
  return [input[0], input[1]]
}

/** @internal 只复制坐标，防止事件处理器通过附加字段修改源对象。 */
export function focusPoint(p: Position3): Point3 {
  if (
    !p ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y) ||
    (p.z !== undefined && !Number.isFinite(p.z))
  )
    throw RangeError('跟随焦点无效')
  return { x: p.x, y: p.y, z: p.z ?? 0 }
}

/**
 * @brief 先让宽容区跟随目标，再对理想焦点做指数平滑。位置只在 step 与 snap 中推进。
 * @details 每个镜头独占一个实例。调用方可从脚底、路径、关节或多个演员的重心计算目标。
 */
export class CameraFollow {
  private readonly margin: Point3
  private readonly bounds: Record<Axis, Range>
  readonly halfLife: number
  private current: Point3
  private goal: Point3
  constructor(start: Position3, options: FollowOptions = {}) {
    const { margin, limits } = options
    this.halfLife = positive(options.halfLife ?? 0)
    this.margin = {
      x: positive(margin?.x ?? 0),
      y: positive(margin?.y ?? 0),
      z: positive(margin?.z ?? 0),
    }
    this.bounds = { x: axisLimits(limits?.x), y: axisLimits(limits?.y), z: axisLimits(limits?.z) }
    this.current = this.constrain(start)
    this.goal = { ...this.current }
  }

  /** @brief 当前平滑后的坐标副本。读值不会触发额外跟随。 */
  get point() {
    return { ...this.current }
  }
  private constrain(p: Position3) {
    const next = focusPoint(p)
    for (const k of axes) next[k] = cap(next[k], ...this.bounds[k])
    return next
  }
  /** @brief 切图或瞬移时同时重置理想位置与当前焦点。 */
  snap(to: Position3) {
    this.current = this.constrain(to)
    this.goal = { ...this.current }
    return this.point
  }
  /** @brief dt 以秒为单位。0 不采样新位置。有限边界按各轴分别钳制。 */
  step(target: Position3, dt: number): Point3 {
    if (!positive(dt)) return this.point
    const point = focusPoint(target)
    const f = this.halfLife ? -Math.expm1((-Math.LN2 * dt) / this.halfLife) : 1
    for (const k of axes) {
      const m = this.margin[k],
        t = point[k]
      const goal = (this.goal[k] = cap(cap(this.goal[k], t - m, t + m), ...this.bounds[k]))
      const mixed = this.current[k] * (1 - f) + goal * f
      // 尾差小于百万分之一像素时停止改变相机，允许静止构图复用缓存。
      this.current[k] = Math.abs(mixed - goal) < 1e-6 ? goal : cap(mixed, ...this.bounds[k])
    }
    return this.point
  }
  save() {
    return { version: 1, point: this.point, goal: { ...this.goal } }
  }
  /** @brief 恢复前验证两个焦点和全部范围，失败不会留下半份状态。 */
  restore(input: unknown) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return false
    const { version, point, goal } = input as ReturnType<CameraFollow['save']>
    const valid = (p: Point3) =>
      p &&
      typeof p === 'object' &&
      !Array.isArray(p) &&
      axes.every((k) => Number.isFinite(p[k]) && p[k] >= this.bounds[k][0] && p[k] <= this.bounds[k][1])
    if (version !== 1 || !valid(point) || !valid(goal)) return false
    this.current = focusPoint(point)
    this.goal = focusPoint(goal)
    return true
  }
}
