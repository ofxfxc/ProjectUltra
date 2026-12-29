/** @file 房间级条件感知。可以组合队友、主角、静态物件与巡逻 NPC。 */
import type { World } from '../world.ts'
import type { Lifetime, Cancel } from '../events/lifetime.ts'
import type { Point, Direction, NPC } from './model.ts'
import { canSee } from './sight.ts'

/** @brief 主角为 $hero，跟随者从 $ally1 开始，其余 id 取自 NPC。 */
export interface Subject extends Point {
  id: string
  kind: 'hero' | 'ally' | 'npc'
  dir: Direction
  npc?: NPC
}
/** @brief 使用 id 或函数按阵营、模板、存档状态等筛选对象。 */
export type SubjectFilter = string | ((subject: Subject, world: World) => boolean)
/** @brief 视野、距离、遮挡与额外谓词同时满足时，该对象对被视作处于范围内。 */
export interface Sensor {
  id: string
  from: SubjectFilter
  to: SubjectFilter
  radius: number
  fov?: number
  throughWalls?: boolean
  when?: (pair: Observation) => boolean
  /** @brief 处于范围内时定期报告，单位为秒。省略则只报告进出边沿。 */
  repeat?: number
}
/** @brief 可见性变化时刻的两个角色、距离和持续时间。 */
export interface Observation {
  world: World
  sensor: string
  from: Subject
  to: Subject
  distance: number
  duration: number
}
interface Pair {
  observation: Observation
  next: number
}

function select(test: SubjectFilter, world: World) {
  return (actor: Subject) => (typeof test === 'string' ? actor.id === test : test(actor, world))
}
function subjects(world: World): Subject[] {
  return [
    { id: '$hero', kind: 'hero', ...world.hero },
    ...world.followers.map((actor, i) => ({ id: '$ally' + (i + 1), kind: 'ally' as const, ...actor })),
    ...world.npcs.map((npc) => ({
      id: npc.id,
      x: npc.x,
      y: npc.y,
      kind: 'npc' as const,
      npc,
      dir: world.agent(npc.id)?.dir ?? npc.patrol?.facing ?? 'down',
    })),
  ]
}

/** @brief 绑定到当前房间。离场时自动停止，传入插件作用域后卸载插件也会停止。 */
export function watch(world: World, sensor: Sensor, owner?: Lifetime): Cancel {
  const { id, from, to, radius, fov = 360, throughWalls, when, repeat } = sensor
  if (
    !id ||
    !Number.isFinite(radius) ||
    radius < 0 ||
    !(fov > 0 && fov <= 360) ||
    (repeat !== undefined && (!Number.isFinite(repeat) || repeat <= 0))
  )
    throw new RangeError('感知参数无效')
  const scope = world.scene.fork(...(owner ? [owner] : []))
  const accepts = select(from, world),
    watches = select(to, world)
  let current = new Map<string, Pair>()
  scope.on('world:motion', ({ data }) => {
    if (data.world !== world) return
    const actors = subjects(world)
    const targets = actors.filter(watches)
    const room = throughWalls ? { ...world.room, solids: undefined } : world.room
    const visible = new Map<string, Pair>()
    for (const a of actors.filter(accepts))
      for (const b of targets) {
        if (a === b || !canSee({ ...a, state: 'patrol' }, { radius, fov }, b, room)) continue
        const key = JSON.stringify([a.kind, a.id, b.kind, b.id])
        const previous = current.get(key)
        const observation: Observation = {
          world,
          sensor: id,
          from: a,
          to: b,
          distance: Math.hypot(a.x - b.x, a.y - b.y),
          duration: previous ? previous.observation.duration + data.dt : 0,
        }
        if (when && !when(observation)) continue
        let next = previous?.next ?? repeat ?? Infinity
        if (!previous) scope.emit('sense:enter', observation, id)
        else if (repeat && next <= observation.duration + 1e-9) {
          scope.emit('sense:stay', observation, id)
          next = repeat * (Math.floor((observation.duration + 1e-9) / repeat) + 1)
        }
        if (scope.disposed) return
        visible.set(key, { observation, next })
      }
    for (const [key, pair] of current) {
      if (!visible.has(key)) scope.emit('sense:leave', pair.observation, id)
      if (scope.disposed) return
    }
    current = visible
  })
  return () => scope.dispose()
}
