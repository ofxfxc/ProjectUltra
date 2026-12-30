/** @file 房间级条件感知。可以组合队友、主角、静态物件与巡逻 NPC。 */
import { synchronous } from '../events/diagnostics.ts'
import type { GameScope } from '../events/game-events.ts'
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
  /** @brief 房间中这份对象的静态定义，巡逻过程中保持稳定。 */
  definition?: Readonly<NPC>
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
  /** @brief 连续满足条件多少移动模拟秒才确认发现。短暂经过不触发任何信号。 */
  delay?: number
  /** @brief 同 ID 下用此值区分新旧目标。默认按对象定义，返回 subject.id 可跨替换延续观察。 */
  identity?: (subject: Subject) => unknown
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

/** @brief 一次连续发现对方的期间。离开、换人或观察者被卸载后自动释放 scope。 */
export interface Detection extends Observation {
  scope: GameScope
}

interface Pair {
  from: unknown
  to: unknown
  observation: Observation
  next: number
  life?: GameScope
}

/** @brief 取得本帧队伍和可见物件的脚底、朝向与稳定标识。世界的可见性决定哪些物件被采样。 */
export function sceneSubjects(world: World): Subject[] {
  return [
    { id: '$hero', kind: 'hero', ...world.hero },
    ...world.followers.map((actor, i) => ({ id: '$ally' + (i + 1), kind: 'ally' as const, ...actor })),
    ...world.selectObjects((npc, definition) => ({
      id: npc.id,
      x: npc.x,
      y: npc.y,
      kind: 'npc' as const,
      npc,
      definition,
      dir: world.agent(npc.id)?.dir ?? npc.patrol?.facing ?? 'down',
    })),
  ]
}

function matches(test: SubjectFilter, s: Subject, w: World) {
  if (typeof test === 'string') return s.id === test
  const value = test(s, w)
  synchronous(value)
  return !!value
}

/** @brief 绑定到当前房间。离场时自动停止，传入插件作用域后卸载插件也会停止。 */
export function watch(world: World, sensor: Sensor, owner?: Lifetime): Cancel {
  const { id, from, to, radius, fov = 360, throughWalls, when, repeat, delay = 0, identity } = sensor
  if (
    !id ||
    !Number.isFinite(radius) ||
    radius < 0 ||
    !(fov > 0 && fov <= 360) ||
    !Number.isFinite(delay) ||
    delay < 0 ||
    (repeat !== undefined && (!Number.isFinite(repeat) || repeat <= 0))
  )
    throw new RangeError('感知参数无效')
  const scope = world.scene.fork(...(owner ? [owner] : []))
  let current = new Map<string, Pair>()
  function problem(error: unknown) {
    scope.diagnostics.fault('sensor', id, error, owner?.owner ?? scope.owner, scope.events.current)
  }
  function leave(pair: Pair) {
    const { life } = pair
    if (!life) return
    try {
      scope.emit('sense:leave', { ...pair.observation, scope: life }, id)
    } finally {
      life.dispose()
    }
  }
  scope.own(() => current.clear())
  scope.on('world:motion', ({ data }) => {
    if (data.world !== world) return
    const observers: Subject[] = [],
      targets: Subject[] = []
    const identities = new Map<Subject, unknown>()
    for (const actor of sceneSubjects(world)) {
      try {
        const a = matches(from, actor, world),
          b = matches(to, actor, world)
        if (!a && !b) continue
        const token = identity ? identity(actor) : (actor.definition ?? actor.id)
        synchronous(token)
        identities.set(actor, token)
        if (a) observers.push(actor)
        if (b) targets.push(actor)
      } catch (error) {
        problem(error)
      }
      if (scope.disposed) return
    }
    const room = throughWalls ? { ...world.room, solids: undefined } : world.room
    const visible = new Map<string, Pair>()
    for (const a of observers)
      for (const b of targets) {
        if (a === b || !canSee({ ...a, state: 'patrol' }, { radius, fov }, b, room)) continue
        const key = JSON.stringify([a.kind, a.id, b.kind, b.id])
        const source = identities.get(a),
          target = identities.get(b)
        let previous = current.get(key)
        if (previous && (!Object.is(source, previous.from) || !Object.is(target, previous.to))) {
          current.delete(key)
          leave(previous)
          if (scope.disposed) return
          previous = undefined
        }
        const observation: Observation = {
          world,
          sensor: id,
          from: a,
          to: b,
          distance: Math.hypot(a.x - b.x, a.y - b.y),
          duration: previous ? previous.observation.duration + data.dt : 0,
        }
        if (when) {
          try {
            const accepted = when(observation)
            synchronous(accepted)
            if (!accepted) continue
          } catch (error) {
            problem(error)
            continue
          }
          if (scope.disposed) return
        }
        const pair: Pair = previous ?? {
          from: source,
          to: target,
          observation,
          next: delay + (repeat ?? Infinity),
        }
        pair.observation = observation
        const t = observation.duration + 1e-9
        if (!pair.life && t >= delay) {
          pair.life = scope.fork()
          scope.emit('sense:enter', { ...observation, scope: pair.life }, id)
        } else if (pair.life && !pair.life.disposed && repeat && pair.next <= t) {
          scope.emit('sense:stay', { ...observation, scope: pair.life }, id)
          pair.next = delay + repeat * (Math.floor((t - delay) / repeat) + 1)
        }
        if (scope.disposed) return
        visible.set(key, pair)
      }
    for (const [key, pair] of current) {
      if (!visible.has(key)) leave(pair)
      if (scope.disposed) return
    }
    current = visible
  })
  return () => scope.dispose()
}
