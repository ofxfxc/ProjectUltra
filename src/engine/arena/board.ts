import type { Box, Point } from './model.ts'
import { Boundary } from './boundary.ts'
import { rectangle, checkRoom, interpolateOutline, validateOutline, type Outline } from './outline.ts'
import type { GravityContact } from '../physics/gravity.ts'
type Morph = { to?: Outline; sample: (ratio: number) => Outline; duration: number; elapsed: number }

/** @brief 动态战场。rotation 按局部中心顺时针旋转，单位为弧度。 */
export type BoardPose = Box & { rotation: number }

type Tween = { from: BoardPose; to: BoardPose; duration: number; elapsed: number }

function valid(p: BoardPose, radius: number) {
  if (
    ![p.left, p.top, p.bottom, p.right, p.rotation].every(Number.isFinite) ||
    p.right - p.left <= 0 ||
    p.bottom - p.top <= 0 ||
    Math.min(p.right - p.left, p.bottom - p.top) < 2 * radius
  )
    throw RangeError('战斗框无法容纳灵魂')
}

/** @brief 维护框的平移、缩放和旋转。所有弹体都使用旋转前的坐标。 */
export class Board {
  private pose: BoardPose
  private tween?: Tween
  private normalized?: Outline
  private boundary?: Boundary
  private transition?: Morph
  private readonly vertical: GravityContact = {
    followBoundary: true,
    limits: (p) => this.boundary!.span(p, false),
  }
  private readonly horizontal: GravityContact = {
    followBoundary: true,
    limits: (p) => this.boundary!.span(p, true),
  }
  private readonly radius: number

  /** @brief 从静态初始位置创建战场。 */
  constructor(box: Box, radius: number, rotation = 0, outline?: Outline) {
    this.radius = radius
    this.pose = { ...box, rotation }
    valid(this.pose, radius)
    if (outline !== undefined) this.morph(outline)
  }

  /** @brief 当前的碰撞边界和绕中心旋转角。 */
  get current(): Readonly<BoardPose> {
    return this.pose
  }

  /** @brief 在 seconds 秒内平滑改变指定边界，可中途重设目标。省略时长则立即生效。 */
  reshape(changes: Partial<BoardPose>, seconds = 0) {
    const to = { ...this.pose, ...changes }
    valid(to, this.radius)
    if (this.normalized) checkRoom(this.normalized, to, this.radius)
    if (this.transition?.to) checkRoom(this.transition.to, to, this.radius)
    if (this.transition && !this.normalized) checkRoom(rectangle, to, this.radius)
    if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('变形时间无效')
    this.tween = undefined
    if (seconds) this.tween = { from: this.pose, to, elapsed: 0, duration: seconds }
    else {
      this.pose = to
      if (this.normalized) this.rebuild()
    }
  }

  /** @brief 旋转之前的实际像素轮廓，普通矩形不创建顶点数组。 */
  get outline(): Outline | undefined {
    return this.boundary?.rim
  }

  /** @brief 判断本地坐标的圆是否完全位于战斗框内。半径默认零，位置按圆心计算。 */
  contains(p: Readonly<Point>, radius = 0) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(radius) || radius < 0)
      return false
    if (this.boundary) return this.boundary.contains(p, radius - this.radius)
    const { left, right, top, bottom } = this.pose
    return p.x >= left + radius && p.x <= right - radius && p.y >= top + radius && p.y <= bottom - radius
  }

  /** @brief 约束灵魂中心。按碰撞半径向内留边，局部坐标就地修改。 */
  confine(point: Point) {
    if (this.boundary) return this.boundary.confine(point)
    const { left, right, top, bottom } = this.pose
    point.x = Math.min(right - this.radius, Math.max(left + this.radius, point.x))
    point.y = Math.min(bottom - this.radius, Math.max(top + this.radius, point.y))
  }

  /** @brief 提供重力控制器需要的斜面截线。矩形沿用原有碰撞路径。 */
  contact(horizontal: boolean): GravityContact | undefined {
    return this.boundary ? (horizontal ? this.horizontal : this.vertical) : undefined
  }

  /** @brief 是否有尚未完成的轮廓渐变。 */
  get morphing() {
    return !!this.transition
  }

  /** @brief 在任意两种凸轮廓之间平滑变形，传入 undefined 恢复矩形。可中途切换、同时旋转和缩放。 */
  morph(outline?: Outline, seconds = 0) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('轮廓变形时间无效')
    const to = outline === undefined ? undefined : validateOutline(outline)
    if (to) {
      checkRoom(to, this.pose, this.radius)
      if (this.tween) checkRoom(to, this.tween.to, this.radius)
    }
    if (!seconds || (!to && !this.normalized)) {
      const next = to && new Boundary(to, this.pose, this.radius)
      this.transition = undefined
      this.normalized = to
      this.boundary = next
      return
    }
    const from = this.normalized ?? rectangle
    checkRoom(from, this.pose, this.radius)
    if (this.tween) checkRoom(from, this.tween.to, this.radius)
    this.transition = {
      to,
      duration: seconds,
      elapsed: 0,
      sample: interpolateOutline(from, to ?? rectangle),
    }
  }

  private rebuild() {
    this.boundary = this.normalized ? new Boundary(this.normalized, this.pose, this.radius) : undefined
  }

  /** @brief 每个物理步更新变形曲线。 */
  update(dt: number) {
    if (!this.tween && !this.transition) return
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('战斗框时间增量无效')
    const before = this.pose
    if (this.tween) this.updatePose(dt)
    const tr = this.transition
    if (tr) {
      tr.elapsed += dt
      if (tr.elapsed + 1e-10 >= tr.duration) {
        this.normalized = tr.to
        this.transition = undefined
      } else {
        const u = tr.elapsed / tr.duration
        this.normalized = tr.sample(u * u * (3 - 2 * u))
      }
    }
    if (
      tr ||
      (this.normalized &&
        (before.left !== this.pose.left ||
          before.right !== this.pose.right ||
          before.top !== this.pose.top ||
          before.bottom !== this.pose.bottom))
    )
      this.rebuild()
  }

  private updatePose(dt: number) {
    const transition = this.tween
    if (!transition) return
    const { from, to, duration } = transition
    transition.elapsed += dt
    if (transition.elapsed + 1e-10 >= duration) {
      this.pose = to
      this.tween = undefined
      return
    }
    const p = transition.elapsed / duration
    const t = p * p * (3 - 2 * p)
    const lerp = (k: keyof BoardPose) => from[k] + (to[k] - from[k]) * t
    this.pose = {
      left: lerp('left'),
      right: lerp('right'),
      top: lerp('top'),
      bottom: lerp('bottom'),
      rotation: lerp('rotation'),
    }
  }

  /** @brief 将屏幕指针转为本地战场坐标。 */
  local(point: Point) {
    return this.transform(point, this.pose.rotation)
  }

  /** @brief 将局部弹心或灵魂位置映射到旋转后的画面，适合叠加演出或文字。 */
  screen(point: Point) {
    return this.transform(point, -this.pose.rotation)
  }

  private transform(point: Point, rotation: number) {
    const { left, right, top, bottom } = this.pose
    if (!rotation) return point
    const cx = (left + right) / 2,
      cy = (top + bottom) / 2
    const x = point.x - cx,
      y = point.y - cy
    const sin = Math.sin(rotation),
      cos = Math.cos(rotation)
    return { x: cx + x * cos + y * sin, y: cy - x * sin + y * cos }
  }
}
