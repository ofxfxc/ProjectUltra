/** @file 事件中的行程指令。与地图持有的路线分开，以便许多规则或角色共用同一组点。 */
import type { World } from '../../../engine/index.ts'
import { itinerary, pathName, motionRange, stopFacings, type Course } from '../movement.ts'
import { integer, pick, valid, readActor } from '../schema.ts'

export const steeringModes = ['pause', 'resume', 'patrol', 'stay'] as const
export const mobileActions = ['course', 'go', 'follow', 'steer'] as const
type Travel = { pace: number; run: boolean }
type Look = (typeof stopFacings)[number]
export type MotionAction = { actor: string } & (
  | { type: 'course'; path: string; watch: boolean }
  | (Travel & { type: 'go'; x: number; y: number; dir: Look; watch: boolean })
  | (Travel & {
      type: 'follow'
      other: string
      distance: number
      dx: number
      dy: number
      watch: boolean
    })
  | { type: 'steer'; mode: (typeof steeringModes)[number]; dir: Look }
)

/** @brief 读入的命令只保存身份，不把已有地图的对象塞进历史。 */
export function readMotionAction(
  type: (typeof mobileActions)[number],
  r: Record<string, unknown>,
  key: string,
): MotionAction {
  const actor = readActor(r.actor, key + '.actor', true)
  const look = () => pick(stopFacings, r.dir, key + '.dir')
  if (type === 'steer')
    return { type, actor, dir: look(), mode: pick(steeringModes, r.mode, key + '.mode') }
  valid(typeof r.watch === 'boolean', key + '.watch')
  const watch = r.watch
  if (type === 'course') return { type, actor, watch, path: pathName(r.path, key + '.path') }
  valid(typeof r.run === 'boolean', key + '.run')
  const num = (k: keyof typeof motionRange) => integer(r[k], motionRange[k], key + '.' + k)
  const base = { actor, pace: num('pace'), run: r.run, watch }
  if (type === 'go')
    return {
      type,
      ...base,
      x: integer(r.x, [0, 768], key + '.x'),
      y: integer(r.y, [0, 432], key + '.y'),
      dir: look(),
    }
  const other = readActor(r.other, key + '.other')
  return { type, ...base, other, distance: num('distance'), dx: num('dx'), dy: num('dy') }
}

/** @brief 向引擎的同一个可取消接口提交。不在这里推测可见性、到达时间或路况。 */
export function moveActor(w: World, a: MotionAction, paths: readonly Course[]) {
  const id = a.actor
  if (a.type === 'course') {
    const route = paths.find((r) => r.id === a.path)
    return !!route && w.orderNpc(id, itinerary(route, a.watch))
  }
  if (a.type === 'steer') {
    const { mode, dir } = a
    return w.orderNpc(
      id,
      mode === 'stay' ? { mode, facing: dir === 'keep' ? undefined : dir } : { mode },
    )
  }
  const gait = { speed: a.pace || undefined, running: a.run }
  if (a.type === 'follow')
    return w.orderNpc(id, {
      mode: 'follow',
      target: a.other,
      watch: a.watch,
      distance: a.distance,
      offset: { x: a.dx, y: a.dy },
      ...gait,
    })
  return w.orderNpc(id, {
    mode: 'path',
    watch: a.watch,
    points: [{ x: a.x, y: a.y, ...gait, facing: a.dir === 'keep' ? undefined : a.dir }],
  })
}
