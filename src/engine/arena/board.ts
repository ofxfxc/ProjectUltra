import type { Box, Point } from './model.ts'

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
  private readonly radius: number

  /** @brief 从静态初始位置创建战场。 */
  constructor(box: Box, radius: number, rotation = 0) {
    this.radius = radius
    this.pose = { ...box, rotation }
    valid(this.pose, radius)
  }

  /** @brief 当前的碰撞边界和绕中心旋转角。 */
  get current(): Readonly<BoardPose> {
    return this.pose
  }

  /** @brief 在 seconds 秒内平滑改变指定边界，可中途重设目标。省略时长则立即生效。 */
  reshape(changes: Partial<BoardPose>, seconds = 0) {
    const to = { ...this.pose, ...changes }
    valid(to, this.radius)
    if (!Number.isFinite(seconds) || seconds < 0) throw RangeError('变形时间无效')
    this.tween = undefined
    if (seconds) this.tween = { from: this.pose, to, elapsed: 0, duration: seconds }
    else this.pose = to
  }

  /** @brief 每个物理步更新变形曲线。 */
  update(dt: number) {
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
