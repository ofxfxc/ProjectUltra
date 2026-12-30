/** @file 房间内的分队行动。正常队列继续沿主角的足迹前进，离队者另有一份真实站位。 */
import { restGait } from './gait.ts'
import type { World } from '../world.ts'
import type { Actor, Point, Room } from './model.ts'
import {
  copyOrder,
  initialStatus,
  readFollower,
  type FollowerOrder,
  type FollowerStatus,
  type FollowerSave,
  type FollowerRequest,
} from './orders.ts'
import { EscortRoute, march } from './escort-route.ts'
import { Exclusive } from '../events/exclusive.ts'

/** @internal 只在有离队成员时执行。导航、存档和事件都以队伍中的零起始位置为索引。 */
export class Escorts {
  private readonly actors = new Map<number, FollowerSave>()
  private readonly locks = new Map<number, Exclusive>()
  private readonly terrain = new EscortRoute()
  private readonly line: Actor[]
  constructor(line: Actor[]) {
    this.line = line
  }
  get active() {
    return !!this.actors.size
  }
  get visible() {
    if (!this.active) return this.line
    return this.line.map((item, index) => this.actors.get(index)?.actor ?? item)
  }
  state(index: number): FollowerStatus | undefined {
    if (!this.valid(index)) return
    return this.actors.get(index)?.status ?? 'trail'
  }
  path(w: World, from: Point, to: Point) {
    return this.terrain.sample(w).route(from, to)
  }
  private valid(index: number) {
    return Number.isSafeInteger(index) && index >= 0 && index < this.line.length
  }
  reset() {
    this.actors.clear()
  }
  stop() {
    for (const { actor } of this.actors.values()) {
      restGait(actor)
    }
  }
  occupied(test: (p: Point) => boolean) {
    for (const unit of this.actors.values()) if (test(unit.actor)) return true
    return false
  }
  /** @brief 只有明确接收的指令才能改变行走。事件内允许指挥队友，不能递归指挥同一个人。 */
  order(w: World, index: number, command: FollowerOrder) {
    if (!this.valid(index)) return false
    let lock = this.locks.get(index)
    if (!lock) {
      lock = new Exclusive()
      this.locks.set(index, lock)
    }
    return lock.run(w.events, 'follower:order', false, () => {
      const scene = w.scene
      const target = '$ally' + (index + 1)
      let order: FollowerOrder
      try {
        const data: FollowerRequest = { world: w, index, order: copyOrder(command, w.room) }
        if (w.events.emit('follower:order', data, target).cancelled || scene.disposed) return false
        order = copyOrder(data.order, w.room)
      } catch (error) {
        w.events.diagnostics.fault('motion', 'follower:order', error, target)
        return false
      }
      const previous = this.actors.get(index)
      if (order.mode === 'return' && !previous) return true
      const actor = { ...(previous?.actor ?? this.line[index]) }
      restGait(actor)
      if (order.mode === 'stay' && order.facing) actor.dir = order.facing
      const status = initialStatus(order)
      this.actors.set(index, { index, actor, order, status })
      w.events.emit(
        'follower:state',
        {
          world: w,
          index,
          order: copyOrder(order, w.room),
          actor: { ...actor },
          status,
          from: previous?.status ?? 'trail',
        },
        target,
      )
      return true
    })
  }
  /** @brief 暂时无路时原地等待。重新开放后下一个子步继续走。 */
  step(w: World, dt: number, interrupted: () => boolean) {
    if (!this.active || dt <= 0) return
    // 固定本次行动名单。后续事件可以取消或换单，不能在本子步多走一次。
    for (const unit of [...this.actors.values()]) {
      const { index, actor, order, status: from } = unit
      if (order.mode === 'stay' || from === 'arrived' || unit !== this.actors.get(index)) continue
      const { x, y } = actor
      const returning = order.mode === 'return'
      const goal = returning ? this.line[index] : order.target
      const result = march(
        actor,
        this.terrain.sample(w),
        goal,
        order.speed ?? (returning ? 248 : 128),
        dt,
      )
      let status: FollowerStatus
      if (result === 'arrived' && returning) {
        status = 'trail'
        this.actors.delete(index)
      } else {
        if (result === 'arrived' && order.mode === 'go' && order.facing) actor.dir = order.facing
        status = unit.status = result === 'moving' && returning ? 'returning' : result
      }
      const report = w.events.wants('follower:motion')
      if (from !== status || report) {
        const data = {
          world: w,
          index,
          from,
          status,
          order: copyOrder(order, w.room),
          actor: { ...(status === 'trail' ? this.line[index] : actor) },
        }
        const target = '$ally' + (index + 1)
        if (from !== status) w.events.emit('follower:state', data, target)
        if (interrupted()) return
        if (report)
          w.events.emit('follower:motion', { ...data, dt, dx: actor.x - x, dy: actor.y - y }, target)
        if (interrupted()) return
      }
    }
  }
  save() {
    return structuredClone([...this.actors.values()])
  }
  restore(entries: unknown, room: Room) {
    if (!Array.isArray(entries) || entries.length > this.line.length) return false
    const next = new Map<number, FollowerSave>()
    try {
      for (const row of entries) {
        const item = readFollower(row, room, this.line.length)
        if (next.has(item.index)) return false
        next.set(item.index, item)
      }
    } catch {
      return false
    }
    this.reset()
    for (const [i, v] of next) this.actors.set(i, v)
    return true
  }
}
