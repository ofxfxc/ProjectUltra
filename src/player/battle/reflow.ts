/** @file 人数变化时的短时换位。只保存画布上的上次采样，逻辑站位与存档始终独立。 */
import type { Encounter } from '../../engine/index.ts'
import type { EnemyPlacement } from './formation.ts'

interface Station {
  count: number
  slot: number
  pose: EnemyPlacement
  from?: EnemyPlacement
  start: number
  duration: number
}
interface Stage {
  tracks: Map<number, Station>
  time: number
}
const stages = new WeakMap<Encounter, Stage>()

/** @brief 为场上仍可见的个体保留位移。时间倒退时丢弃旧插值，避免回放跳帧后残影。 */
export function advanceStage(battle: Encounter, slots: readonly number[], time: number) {
  let s = stages.get(battle)
  if (!s || time < s.time) {
    s = { tracks: new Map(), time }
    stages.set(battle, s)
  }
  const tracks = s.tracks
  s.time = time
  for (const index of tracks.keys()) if (!slots.includes(index)) tracks.delete(index)
  /** @brief 站位再次改变时从上次实际画出的结果继续。进场、战斗框展开与主题的实时位置仍逐帧采样。 */
  return (index: number, at: EnemyPlacement): EnemyPlacement & { dock?: EnemyPlacement } => {
    const slot = slots.indexOf(index)
    const count = slots.length
    let prev = tracks.get(index)
    if (!prev || count !== prev.count || slot !== prev.slot) {
      prev = {
        slot,
        count,
        start: time,
        pose: at,
        from: prev?.pose,
        duration: at.reflow ?? 0.24,
      }
      tracks.set(index, prev)
    }
    const { from, duration, start } = prev
    if (!from || duration <= 0 || time - start >= duration) {
      prev.from = undefined
      prev.pose = at
      return at
    }
    const t = Math.min(1, Math.max(0, (time - start) / duration))
    const k = t * t * (3 - 2 * t)
    const lerp = (a: number, b: number) => a + k * (b - a)
    prev.pose = {
      ...at,
      x: Math.round(lerp(from.x, at.x)),
      y: Math.round(lerp(from.y, at.y)),
      scale: lerp(from.scale, at.scale),
      clearance: Math.round(lerp(from.clearance ?? 116 * from.scale, at.clearance ?? 116 * at.scale)),
    }
    return { ...prev.pose, dock: at }
  }
}
