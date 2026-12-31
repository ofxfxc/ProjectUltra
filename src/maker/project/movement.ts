/** @file 路线是房间内可共用的动作素材。多个实例引用同一路线，各自保存路点和等待时间。 */
import type { Direction, NpcFinish, NpcPlan, NpcStatus, Patrol, Point } from '../../engine/index.ts'
import { messageName } from './logic/topics.ts'
import { travelLimits, type Placement } from './placement.ts'
import { facings } from './route.ts'
import { integer, object, pick, valid } from './schema.ts'

/** @brief 仅限制单页编辑器的撤销和交换数据。引擎脚本使用 NpcPlan。 */
export const courseLimit = 32
export const stopLimit = 64
export const courseEnds = ['stay', 'bounce', 'loop', 'patrol'] as const satisfies readonly NpcFinish[]
export const talkFacings = ['hero', 'keep', ...facings] as const
export const stopFacings = ['keep', ...facings] as const
export const motionRange = {
  speed: [1, 960],
  pace: [0, 960],
  wait: [0, 600000],
  radius: [1, 900],
  fov: [1, 360],
  acceleration: [0, 8000],
  alert: [0, 60000],
  memory: [0, 60000],
  grace: [0, 60000],
  distance: [0, 900],
  dx: [-768, 768],
  dy: [-432, 432],
} as const
export const journeyStates = [
  'moving',
  'waiting',
  'arrived',
  'blocked',
  'paused',
  'holding',
  'near',
  'missing',
  'patrol',
] as const satisfies readonly NpcStatus[]
export type Watch = Record<
  'radius' | 'fov' | 'speed' | 'acceleration' | 'alert' | 'memory' | 'grace',
  number
>
/** @brief 朝向、常速、进场路线与主动警戒分别配置。追上后是否互动沿用物件的按键或接触方式。 */
export interface Movement {
  dir: Direction
  talk?: (typeof talkFacings)[number]
  speed: number
  path?: string
  chase?: Watch
}
/** @brief pace 设为零时使用角色自己的常速，wait 的单位是毫秒。cue 与动画标记使用同一命名规则。 */
export interface Stop extends Point {
  pace: number
  run: boolean
  wait: number
  dir: (typeof stopFacings)[number]
  cue: string
}
export interface Course {
  id: string
  title: string
  finish: NpcFinish
  points: Stop[]
}

export const newMotion = (): Movement => ({ dir: 'down', speed: 74 })
export const newWatch = (): Watch => ({
  radius: 162,
  fov: 120,
  speed: 174,
  acceleration: 320,
  alert: 360,
  memory: 1150,
  grace: 1500,
})
export const newStop = ({ x, y }: Point): Stop => ({
  x,
  y,
  pace: 0,
  run: false,
  wait: 0,
  dir: 'keep',
  cue: '',
})
export function newCourse(paths: readonly Course[], at: Point): Course {
  let n = 1
  while (paths.some((p) => p.id === 'path-' + n)) n++
  return { id: 'path-' + n, title: '', finish: 'bounce', points: [newStop(at)] }
}
/** @brief 路线 ID 只在房间内唯一。即使改名或转交另一人，已布置的指令仍指向它。 */
export function pathName(raw: unknown, key: string) {
  valid(typeof raw === 'string' && /^path-[a-z0-9]{1,24}$/.test(raw), key)
  return raw
}
function alarm(raw: unknown, key: string) {
  const a = object(raw, key)
  const next = newWatch()
  for (const k of Object.keys(next) as (keyof Watch)[])
    next[k] = integer(a[k], motionRange[k], key + '.' + k)
  return next
}
export function readMotion(raw: unknown, key: string): Movement {
  const m = object(raw, key)
  return {
    dir: pick(facings, m.dir, key + '.dir'),
    ...(m.talk !== undefined ? { talk: pick(talkFacings, m.talk, key + '.talk') } : {}),
    speed: integer(m.speed, motionRange.speed, key + '.speed'),
    ...(m.path !== undefined ? { path: pathName(m.path, key + '.path') } : {}),
    ...(m.chase !== undefined ? { chase: alarm(m.chase, key + '.chase') } : {}),
  }
}
function readStop(raw: unknown, key: string, map: Placement): Stop {
  const m = object(raw, key)
  const limits = travelLimits(map)
  const cue = m.cue === '' ? '' : messageName(m.cue)
  valid(cue !== undefined, key + '.cue')
  valid(typeof m.run === 'boolean', key + '.run')
  return {
    x: integer(m.x, limits.x, key + '.x'),
    y: integer(m.y, limits.y, key + '.y'),
    pace: integer(m.pace, motionRange.pace, key + '.pace'),
    run: m.run,
    wait: integer(m.wait, motionRange.wait, key + '.wait'),
    dir: pick(stopFacings, m.dir, key + '.dir'),
    cue,
  }
}
/** @brief 动态地形可能临时堵住路点。只核对坐标边界，通行性由导航器在执行时重新判定。 */
export function readPaths(raw: unknown, map: Placement): Course[] {
  valid(Array.isArray(raw) && raw.length <= courseLimit, 'paths')
  const seen = new Set<string>()
  return Array.from(raw, (p, i) => {
    const key = 'paths.' + i
    const m = object(p, key)
    const id = pathName(m.id, key + '.id')
    valid(!seen.has(id), key + '.id')
    seen.add(id)
    valid(
      typeof m.title === 'string' && m.title.length <= 36 && !/[\0\r\n]/.test(m.title),
      key + '.title',
    )
    valid(
      Array.isArray(m.points) && m.points.length > 0 && m.points.length <= stopLimit,
      key + '.points',
    )
    return {
      id,
      title: m.title,
      finish: pick(courseEnds, m.finish, key + '.finish'),
      points: Array.from(m.points, (s, j) => readStop(s, key + '.points.' + j, map)),
    }
  })
}

/** @brief 移动不隐式增加接触。只有物件明确设为接触时才有触发半径。 */
export function patrol({ dir, speed, chase, talk = 'hero' }: Movement): Patrol {
  const base = { facing: dir, speed, talk }
  if (!chase) return base
  const { alert, memory, grace, acceleration, fov, radius } = chase
  return {
    ...base,
    chase: {
      fov,
      radius,
      speed: chase.speed,
      contact: false,
      ...(acceleration ? { acceleration } : {}),
      alert: alert / 1000,
      memory: memory / 1000,
      grace: grace / 1000,
    },
  }
}

/** @brief 转成普通移动计划。进入房间的默认行程允许追击插入，事件可指定不受追击打断。 */
export function itinerary(course: Course, watch = true): NpcPlan {
  return {
    mode: 'path',
    finish: course.finish,
    watch,
    points: course.points.map(({ x, y, pace, run, wait, dir, cue }) => ({
      x,
      y,
      running: run,
      ...(pace ? { speed: pace } : {}),
      ...(wait ? { wait: wait / 1000 } : {}),
      ...(dir === 'keep' ? {} : { facing: dir }),
      ...(cue ? { cue } : {}),
    })),
  }
}
