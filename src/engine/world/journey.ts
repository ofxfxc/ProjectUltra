/** @file 在巡逻和单步接管之间安排连续行动。只有导航实际执行了这一段才改变路线进度。 */
import type { World } from '../world.ts'
import type { NPC, Point } from './model.ts'
import type { AgentSave } from './pursuit.ts'
import type { NpcOrder, NpcOutcome } from './steering.ts'
import {
  copyNpcCommand,
  type NpcChange,
  type NpcCommand,
  type NpcJourney,
  type NpcRequest,
  type NpcStatus,
} from './itinerary.ts'
import { Exclusive } from '../events/exclusive.ts'
import { distance, facing } from './terrain.ts'
import { restGait } from './gait.ts'

const locks = new WeakMap<AgentSave, Exclusive>()

export function npcStatus(a: Readonly<AgentSave>): NpcStatus {
  return a.journey?.paused ? 'paused' : (a.journey?.status ?? 'patrol')
}

function change(
  world: World,
  a: AgentSave,
  from: NpcStatus,
  extra: Partial<Pick<NpcChange, 'command' | 'point' | 'cue'>> = {},
) {
  if (!world.events.wants('npc:state')) return
  world.events.emit(
    'npc:state',
    { world, id: a.id, status: npcStatus(a), from, index: a.journey?.index, ...extra },
    a.id,
  )
}

/** @internal 请求前后都校验。换房间或重建同名对象时，旧请求不能控制新角色。 */
export function orderAgent(w: World, a: AgentSave, command: NpcCommand) {
  const id = a.id
  let lock = locks.get(a)
  if (!lock) locks.set(a, (lock = new Exclusive()))
  return lock.run(w.events, 'npc:order', false, () => {
    const scene = w.scene
    if (scene.disposed) return false
    let next: NpcCommand
    try {
      const request: NpcRequest = { world: w, id, command: copyNpcCommand(command, w.room, id) }
      if (w.events.emit('npc:order', request, id).cancelled || scene.disposed || w.agent(id) !== a)
        return false
      next = copyNpcCommand(request.command, w.room, id)
    } catch (error) {
      w.events.diagnostics.fault('motion', 'npc:order', error, id)
      return false
    }
    const from = npcStatus(a)
    if (next.mode === 'pause' || next.mode === 'resume') {
      if (!a.journey) return false
      if (a.journey.paused === (next.mode === 'pause')) return true
      a.journey = { ...a.journey, paused: next.mode === 'pause' }
    } else if (next.mode === 'patrol') {
      if (!a.journey) return true
      delete a.journey
    } else {
      if (!next.watch && a.state !== 'patrol') {
        a.state = 'patrol'
        a.wait = 0
        a.speed = 0
        delete a.lastSeen
      }
      a.journey = {
        plan: next,
        index: 0,
        backwards: false,
        paused: false,
        left: 0,
        status: next.mode === 'stay' ? 'holding' : 'moving',
      }
      if (next.mode === 'stay' && next.facing) a.dir = next.facing
    }
    restGait(a)
    change(w, a, from, { command: next.mode })
    return true
  })
}

interface Pending {
  state: NpcJourney
  order: NpcOrder
  follow?: 'near' | 'missing'
}

function find(w: World, nearby: readonly NPC[], target: string): Point | undefined {
  if (target === '$hero') return w.hero
  if (/^\$ally[1-9]\d*$/.test(target)) return w.followers[Number(target.slice(5)) - 1]
  return nearby.find((n) => n.id === target)
}

/** @internal 不预支时间。高优先级脚本提供单步目标或取消时不调用本函数。 */
export function segment(w: World, a: AgentSave, npcs: readonly NPC[], state: NpcJourney): Pending {
  const { plan } = state,
    { contact } = plan
  if (state.paused || state.status === 'waiting' || state.status === 'arrived')
    return { state, order: { contact } }
  if (plan.mode === 'stay') return { state, order: { contact, facing: plan.facing } }
  if (plan.mode === 'path') {
    const goal = plan.points[state.index]
    return {
      state,
      order: { goal: { x: goal.x, y: goal.y }, speed: goal.speed, running: goal.running, contact },
    }
  }
  const aim = find(w, npcs, plan.target)
  if (!aim) return { state, order: { contact }, follow: 'missing' }
  const goal = { x: aim.x + (plan.offset?.x ?? 0), y: aim.y + (plan.offset?.y ?? 0) }
  if (distance(a, goal) <= (plan.distance ?? 0) + 1e-6) {
    const look = aim.x !== a.x || aim.y !== a.y ? facing(aim.x - a.x, aim.y - a.y) : undefined
    return { state, order: { contact, facing: look }, follow: 'near' }
  }
  return { state, order: { goal, speed: plan.speed, running: plan.running, contact } }
}

function forward(a: AgentSave, state: NpcJourney) {
  const { plan } = state
  if (plan.mode !== 'path') return
  const end = plan.points.length - 1
  state.left = 0
  state.status = 'moving'
  if (plan.finish === 'bounce' && end > 0) {
    if (state.index === end) state.backwards = true
    if (state.index === 0) state.backwards = false
    state.index += state.backwards ? -1 : 1
  } else if (state.index < end) state.index++
  else if (plan.finish === 'loop' || plan.finish === 'bounce') state.index = 0
  else if (plan.finish === 'patrol') delete a.journey
  else state.status = 'arrived'
}

/** @internal 每一步最多抵达一个路点。同点循环也不会递归。先提交再通知，允许当场换单。 */
export function settle(w: World, a: AgentSave, owned: Pending, result: NpcOutcome, dt: number) {
  const { state, follow } = owned
  if (a.journey !== state || state.paused || dt <= 0 || result === 'paused') return
  const { plan, index } = state,
    from = state.status
  if (plan.mode === 'follow') {
    state.status =
      follow ?? (result === 'blocked' ? 'blocked' : result === 'arrived' ? 'near' : 'moving')
  } else if (plan.mode === 'path' && from !== 'arrived') {
    if (from === 'waiting') {
      state.left = Math.max(0, state.left - dt)
      if (state.left <= 1e-9) forward(a, state)
    } else if (result === 'arrived') {
      const stop = plan.points[index]
      if (stop.facing) a.dir = stop.facing
      if (stop.wait) {
        state.left = stop.wait
        state.status = 'waiting'
      } else forward(a, state)
      change(w, a, from, { point: index, cue: stop.cue })
      return
    } else state.status = result === 'blocked' ? 'blocked' : 'moving'
  }
  if (from !== npcStatus(a)) change(w, a, from)
}
