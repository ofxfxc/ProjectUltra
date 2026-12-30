/** @file 将实际走过的路程与经过的秒数分开。渲染端自己决定按哪一个时钟采样。 */
import type { Actor } from './model.ts'

/** @brief 重置本次连续移动的里程和秒数。传送、归队、停下或另起一段表演时使用。 */
export function restGait(actor: Actor) {
  actor.walk = -1
  actor.running = false
  delete actor.walkPixels
  delete actor.runPixels
}
/** @brief 记录这一逻辑步的移动，距离是碰撞解算后沿路径实际通过的逻辑像素数。
 * @param actor 要更新的角色。只改变运动时钟，不改变位置或朝向。
 * @param dt 非负逻辑秒数。
 * @param distance 实际走过的非负路程，0 表示停止。
 * @param running 这一步是走还是跑。切换步态时保留两种累计里程。
 */
export function advanceGait(actor: Actor, dt: number, distance: number, running = false) {
  if (!Number.isFinite(dt) || dt < 0 || !Number.isFinite(distance) || distance < 0)
    throw RangeError('gait.step')
  if (!distance || !dt) return restGait(actor)
  const next = Math.max(actor.walk, 0) + dt
  const walk = (actor.walk < 0 ? 0 : (actor.walkPixels ?? 0)) + (running ? 0 : distance)
  const run = (actor.walk < 0 ? 0 : (actor.runPixels ?? 0)) + (running ? distance : 0)
  if (!Number.isFinite(next) || !Number.isFinite(walk) || !Number.isFinite(run))
    throw RangeError('gait.total')
  actor.walk = next
  actor.running = running
  actor.walkPixels = walk
  actor.runPixels = run
}

/** @internal 允许没有里程数据的既有存档。此后两项一起保存。 */
export function validGait({ walkPixels: w, runPixels: r }: Actor) {
  return (
    (w === undefined && r === undefined) ||
    (typeof w === 'number' &&
      typeof r === 'number' &&
      Number.isFinite(w) &&
      Number.isFinite(r) &&
      w >= 0 &&
      r >= 0)
  )
}
