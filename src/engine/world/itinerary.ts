/** @file 移动角色收到的持久指令。只存世界坐标、目标身份和进度，不保存导航缓存。 */
import type { World } from '../world.ts'
import type { Direction, Point, Room } from './model.ts'
import { inside, screen } from './terrain.ts'

/** @brief 单个落脚点。速度和跑姿用于前往这里的路段，朝向和停留秒数在抵达后生效。 */
export interface NpcStop extends Point {
  speed?: number
  running?: boolean
  facing?: Direction
  wait?: number
  /** @brief 供事件订阅读取的自定义标记。 */
  cue?: string
}

/** @brief 走完后留在原地、交回巡逻、回到第一点或原路折返。 */
export type NpcFinish = 'stay' | 'patrol' | 'loop' | 'bounce'

/** @brief contact 只控制本次计划是否触发接触。手动交谈、可见和碰撞各用原条件。 */
export type NpcPlan = {
  contact?: boolean
  /** @brief 开启时，看到主角会暂时让位给原有追击。丢失目标后继续未走完的路段。 */
  watch?: boolean
} & (
  | { mode: 'stay'; facing?: Direction }
  | { mode: 'path'; points: readonly NpcStop[]; finish?: NpcFinish }
  | {
      mode: 'follow'
      /** @brief 可见物件 ID、$hero 或 $ally1 等队员 ID。对象暂时消失时等它回来。 */
      target: string
      /** @brief 相对目标脚底的偏移，按地图坐标计算。 */
      offset?: Point
      /** @brief 与希望站位相距多少像素时停步。 */
      distance?: number
      speed?: number
      running?: boolean
    }
)

/** @brief pause 保留当前路段和等候时间。patrol 丢弃临时计划，交回原本的巡逻与追击。 */
export type NpcCommand = NpcPlan | { mode: 'pause' } | { mode: 'resume' } | { mode: 'patrol' }

/** @brief 无计划时是 patrol。暂停时以 paused 覆盖当前状态，随行目标不可见时是 missing。 */
export type NpcStatus =
  | 'patrol'
  | 'paused'
  | 'moving'
  | 'waiting'
  | 'blocked'
  | 'arrived'
  | 'missing'
  | 'near'
  | 'holding'

/** @brief 脚本接管期间的读档信息。index 从零开始，left 按地图模拟秒计时。 */
export interface NpcJourney {
  plan: NpcPlan
  index: number
  backwards: boolean
  left: number
  paused: boolean
  status: Exclude<NpcStatus, 'patrol' | 'paused'>
}

/** @brief 指令生效前的独立副本。允许监听器重写 command 或取消。 */
export interface NpcRequest {
  world: World
  id: string
  command: NpcCommand
}

/** @brief 仅在接受指令、进度改变、到点和实际状态改变时发送。point 和 cue 描述刚到的路点。 */
export interface NpcChange {
  world: World
  id: string
  from: NpcStatus
  status: NpcStatus
  /** @brief 目前活动的路点，完成并交还巡逻后为空。 */
  index?: number
  /** @brief 收到的指令，行走中的自然变化不含此项。 */
  command?: NpcCommand['mode']
  point?: number
  cue?: string
}

const object = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
const nonnegative = (n: number) => Number.isFinite(n) && n >= 0
const valid = (p: Point) => object(p) && Number.isFinite(p.x) && Number.isFinite(p.y)
const directions = ['up', 'down', 'left', 'right']

function turn(facing: Direction | undefined) {
  if (facing === undefined) return {}
  if (!directions.includes(facing)) throw RangeError('移动角色的朝向无效')
  return { facing }
}
function gait({ speed, running }: Pick<NpcStop, 'speed' | 'running'>) {
  if (speed !== undefined && (!Number.isFinite(speed) || speed <= 0)) throw RangeError('行进速度无效')
  if (running !== undefined && typeof running !== 'boolean') throw TypeError('跑姿开关无效')
  return { ...(speed !== undefined ? { speed } : {}), ...(running !== undefined ? { running } : {}) }
}

function stop(p: NpcStop, room: Room, index: number): NpcStop {
  if (!valid(p) || !inside(p, room.bounds ?? screen)) throw RangeError('移动目标越界 #' + index)
  const { x, y, wait, cue } = p
  if (wait !== undefined && !nonnegative(wait)) throw RangeError('停留时间无效 #' + index)
  if (cue !== undefined && (typeof cue !== 'string' || !cue || cue.length > 512))
    throw TypeError('到点标记无效 #' + index)
  return {
    x,
    y,
    ...turn(p.facing),
    ...gait(p),
    ...(wait !== undefined ? { wait } : {}),
    ...(cue ? { cue } : {}),
  }
}

/** @brief 重建纯数据指令。落点可以暂时被墙占用，行走时会等待通路。 */
export function copyNpcCommand(input: NpcCommand, room: Room, id: string): NpcCommand {
  if (!object(input)) throw TypeError('移动指令无效')
  const { mode } = input
  if (mode === 'patrol' || mode === 'pause' || mode === 'resume') return { mode }
  const plan = copyPlan(input, room, id)
  for (const key of ['contact', 'watch'] as const) {
    const value = input[key]
    if (value === undefined) continue
    if (typeof value !== 'boolean') throw TypeError('行动开关无效 ' + key)
    plan[key] = value
  }
  return plan
}

function copyPlan(input: NpcPlan, room: Room, id: string): NpcPlan {
  if (input.mode === 'stay') return { mode: 'stay', ...turn(input.facing) }
  if (input.mode === 'follow') {
    const { target, offset, distance } = input
    if (typeof target !== 'string' || !target || target === id) throw RangeError('跟随对象无效')
    if (offset !== undefined && !valid(offset)) throw RangeError('跟随偏移无效')
    if (distance !== undefined && !nonnegative(distance)) throw RangeError('跟随距离无效')
    return {
      mode: 'follow',
      target,
      ...gait(input),
      ...(offset ? { offset: { x: offset.x, y: offset.y } } : {}),
      ...(distance !== undefined ? { distance } : {}),
    }
  }
  if (
    input.mode !== 'path' ||
    !Array.isArray(input.points) ||
    !input.points.length ||
    input.points.length > 65535
  )
    throw RangeError('路线需要 1 至 65535 个路点')
  const { finish, points } = input
  if (finish !== undefined && !['stay', 'patrol', 'loop', 'bounce'].includes(finish))
    throw RangeError('路线终点行为无效')
  return {
    mode: 'path',
    points: Array.from(points, (p, i) => stop(p, room, i)),
    ...(finish ? { finish } : {}),
  }
}

/** @internal 还原前检查路点和等待进度。墙壁和可见性变化不会使尚未抵达的目标作废。 */
export function readJourney(raw: NpcJourney, room: Room, id: string): NpcJourney {
  const plan = copyNpcCommand(raw.plan, room, id)
  const { index, backwards, left, paused, status } = raw
  if (
    !Number.isSafeInteger(index) ||
    index < 0 ||
    typeof backwards !== 'boolean' ||
    typeof paused !== 'boolean' ||
    !nonnegative(left)
  )
    throw RangeError('路线进度无效')
  if (plan.mode === 'path') {
    const p = plan.points[index]
    const arrived = status === 'arrived'
    if (
      !p ||
      !['arrived', 'blocked', 'waiting', 'moving'].includes(status) ||
      (backwards && (plan.finish !== 'bounce' || index === plan.points.length - 1)) ||
      (status === 'waiting' ? !(left > 0 && left <= (p.wait ?? 0)) : left !== 0) ||
      // 等候期间 npc:drive 可以把人挪开。只复核计时与进度，位置已由移动代理单独校验。
      (arrived && (index !== plan.points.length - 1 || (plan.finish ?? 'stay') !== 'stay'))
    )
      throw RangeError('路点与进度或计时不符')
  } else {
    if (index !== 0 || left || backwards) throw RangeError('无路线的行动含有路点')
    if (plan.mode === 'stay') {
      if (status !== 'holding') throw RangeError('等候进度无效')
    } else if (plan.mode !== 'follow' || !['moving', 'missing', 'near', 'blocked'].includes(status))
      throw RangeError('跟随进度无效')
  }
  return { plan, index, backwards, left, paused, status }
}
