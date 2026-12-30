/** @file 屏幕方向按观察位置求值，既可处理平面旋转也可处理透视边缘。 */
import type { Actor, Direction, Point, Projection } from '../../engine/index.ts'

/** @brief 把世界中的四向朝向投到屏幕，不改变碰撞、AI 视野和按键判断。 */
export function screenFacing(camera: Projection, actor: Readonly<Actor>): Direction {
  const { x, y, dir } = actor
  const dx = Number(dir === 'right') - Number(dir === 'left')
  const dy = Number(dir === 'down') - Number(dir === 'up')
  const a = camera.project(actor),
    b = camera.project({ x: x + dx, y: y + dy })
  if (!a || !b) return dir
  const hx = b.x - a.x,
    hy = b.y - a.y
  if (Math.hypot(hx, hy) < 1e-6) return dir
  return Math.abs(hx) > Math.abs(hy) ? (hx < 0 ? 'left' : 'right') : hy < 0 ? 'up' : 'down'
}

/** @brief 视觉重叠随屏幕缩放与转向而变。只处理脚底更靠近相机的遮挡物。 */
export function inFront(camera: Projection, hero: Point, other: Point, height = 56) {
  const a = camera.project(hero),
    b = camera.project(other)
  if (!a || !b) return false
  const ahead = Math.abs(b.depth - a.depth) < 1e-6 ? b.y > a.y : b.depth > a.depth
  return (
    ahead &&
    Math.abs(a.x - b.x) < 15 * (a.scale + b.scale) &&
    Math.abs(a.y - b.y) < height * Math.max(a.scale, b.scale)
  )
}
