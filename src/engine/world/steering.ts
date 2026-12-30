/** @file 将作者的临时目标交给地图原有的导航和接触判定。 */
import type { World } from '../world.ts'
import type { AgentSave } from './pursuit.ts'
import type { NPC, Direction, Point } from './model.ts'

/** @brief 仅对此子步生效的行动。不给 goal 表示原地待命。速度按世界像素每秒计算。 */
export interface NpcOrder {
  goal?: Point
  speed?: number
  facing?: Direction
  running?: boolean
  /** @brief 设为 false 可暂时忽略接触触发，例如一个正在退场的角色。 */
  contact?: boolean
}

/** @brief 未指定 order 时保留当前巡逻或追击。取消则本步暂停移动和接触。 */
export interface NpcDrive {
  world: World
  npc: Readonly<NPC>
  actor: Readonly<AgentSave>
  dt: number
  order?: NpcOrder
}

/** @brief 一次目标执行的结果。default 表示仍由原本的巡逻与追逐逻辑决定。 */
export type NpcOutcome = 'default' | 'paused' | 'holding' | 'moving' | 'arrived' | 'blocked'

/** @brief NPC 本步真实位移、目标处理状态和是否触发了接触。 */
export interface NpcMotion extends NpcDrive {
  from: Point
  dx: number
  dy: number
  result: NpcOutcome
  contact: boolean
}

function checked(order: NpcOrder) {
  const { goal, speed, facing, running, contact } = order
  if (
    (goal !== undefined && (!goal || ![goal.x, goal.y].every(Number.isFinite))) ||
    (speed !== undefined && (!Number.isFinite(speed) || speed <= 0)) ||
    (facing !== undefined && !['left', 'right', 'up', 'down'].includes(facing)) ||
    (running !== undefined && typeof running !== 'boolean') ||
    (contact !== undefined && typeof contact !== 'boolean')
  )
    throw RangeError('NPC 行动参数无效')
  return { goal: goal ? { x: goal.x, y: goal.y } : undefined, speed, facing, running, contact }
}

/** @internal 无人直接监听时不构造载荷，不改变地图采样频率。 */
export function steering(world: World, interrupted: () => boolean) {
  const bus = world.events
  const control = bus.listening('npc:drive')
  const report = bus.listening('npc:motion')
  return {
    world,
    active: control || report || bus.listening('npc:state'),
    interrupted,
    drive(npc: NPC, actor: AgentSave, dt: number) {
      if (!control) return
      const data: NpcDrive = { world, npc, actor, dt }
      const signal = bus.emit('npc:drive', data, npc.id)
      if (signal.cancelled) return false
      if (data.order === undefined) return
      try {
        return checked(data.order)
      } catch (error) {
        bus.diagnostics.fault('motion', 'npc:drive', error, npc.id, signal.id)
        return false
      }
    },
    done(
      npc: NPC,
      actor: AgentSave,
      dt: number,
      order: NpcOrder | false | undefined,
      from: Point,
      result: NpcOutcome,
      contact: boolean,
    ) {
      if (report)
        bus.emit(
          'npc:motion',
          {
            world,
            npc,
            actor,
            dt,
            order: order || undefined,
            from,
            dx: actor.x - from.x,
            dy: actor.y - from.y,
            result,
            contact,
          },
          npc.id,
        )
    },
  }
}
