/** @file 单场景的行走范围、追击路线和坐标约束。 */
import { facings } from './route.ts'
import { challenge } from './lineups.ts'
import { pick, valid } from './schema.ts'
import { openFoot, readGround, type Ground } from './ground.ts'
import type { NPC, Point } from '../../engine/index.ts'

export const targets = ['spawn', 'post', 'rover', 'turn'] as const
export const paths = ['absent', 'patrol', 'chase'] as const
export type Target = (typeof targets)[number]
/** @brief 所有坐标均为角色脚底逻辑像素。延迟按行走的毫秒计，不包含停留时间。 */
export type Placement = Record<Target, Point> & {
  ground?: Ground
  /** @brief 省略时保留原有向导。关闭后，预留站位不再影响地形、物件和落脚点。 */
  guide?: boolean
  /** @brief 当前房间向导和巡逻者各自进入的场次。 */
  talkBattle?: string
  hunt?: string
  facing?: (typeof facings)[number]
  behavior: (typeof paths)[number]
  delay: number
  reach: number
  pace: number
}

export const area = { x: 48, y: 278, w: 672, h: 102 }
export const mapLimits = {
  x: [area.x, area.x + area.w],
  y: [area.y, area.y + area.h],
  delay: [110, 550],
  reach: [60, 320],
  pace: [70, 270],
} as const

const gardenArea = { x: 24, y: 60, w: 720, h: 332 }
const fullLimits = { ...mapLimits, x: [24, 744], y: [60, 392] } as const
/** @brief 默认码头只在栈桥行走。可编辑地面使用更大的范围，预留角色身高和编辑标记。 */
export const travelArea = (map: Placement) => (map.ground ? gardenArea : area)
export const travelLimits = (map: Placement) => (map.ground ? fullLimits : mapLimits)
export function clearFloor(map: Placement) {
  return (
    !map.ground ||
    (openFoot(map.ground, map.spawn) && (map.guide === false || openFoot(map.ground, map.post)))
  )
}

/** @brief 兼容第一批只包含剧本与战斗的草稿。 */
export function originalMap(): Placement {
  return {
    spawn: { x: 288, y: 334 },
    post: { x: 343, y: 314 },
    rover: { x: 604, y: 354 },
    turn: { x: 390, y: 348 },
    behavior: 'absent',
    delay: 290,
    reach: 182,
    pace: 166,
  }
}

/** @brief 不允许队长与向导重叠，或出生时已经被巡逻员碰到。 */
export function separated(map: Placement) {
  const distance = (p: Point) => Math.hypot(map.spawn.x - p.x, map.spawn.y - p.y)
  return (
    (map.guide === false || distance(map.post) >= 32) &&
    (map.behavior === 'absent' || distance(map.rover) >= 36)
  )
}

/** @brief 只接受可落脚的整数坐标。编辑和导入走同一条校验路径。 */
export function readPlacement(data: unknown): Placement {
  const p = data as Placement
  if (!p || !paths.includes(p.behavior)) throw new RangeError('behavior')
  function within(n: number, name: keyof typeof mapLimits) {
    const [min, max] = travelLimits(result)[name]
    if (!Number.isSafeInteger(n) || n < min || n > max) throw new RangeError(name)
    return n
  }
  const result = originalMap()
  if (p.ground !== undefined) result.ground = readGround(p.ground)
  if (p.guide !== undefined && typeof p.guide !== 'boolean') throw new RangeError('guide')
  if (p.guide === false) result.guide = false
  for (const key of ['hunt', 'talkBattle'] as const) {
    const value = p[key]
    if (value !== undefined) {
      valid(typeof value === 'string' && /^(?:dusk|battle-[1-9][0-9]{0,7})$/.test(value), key)
      result[key] = value
    }
  }
  if (p.facing !== undefined) result.facing = pick(facings, p.facing, 'facing')
  result.behavior = p.behavior
  for (const name of ['delay', 'reach', 'pace'] as const) result[name] = within(p[name], name)
  for (const key of targets) result[key] = { x: within(p[key]?.x, 'x'), y: within(p[key]?.y, 'y') }
  if (!clearFloor(result)) throw new RangeError('ground.position')
  if (!separated(result)) throw new RangeError('spawn')
  return result
}

/** @brief 巡逻者的隐藏条件使用该房间选择的场次进度。 */
export function wandering(map: Placement, name = '@moth'): NPC[] {
  if (map.behavior === 'absent') return []
  const pursuit = map.behavior === 'chase'
  return [
    {
      id: 'stray',
      name,
      ...map.rover,
      passable: true,
      touch: 26,
      hiddenBy: challenge(map.hunt).set,
      patrol: {
        facing: map.turn.x < map.rover.x ? 'left' : 'right',
        speed: 58,
        pause: 0.5,
        waypoints: [map.turn],
        chase: pursuit
          ? {
              radius: map.reach,
              fov: 125,
              alert: 0.44,
              speed: map.pace,
              acceleration: 350,
              memory: 1.3,
              grace: 1.7,
            }
          : undefined,
      },
      lines: [{ text: '', auto: true, ...challenge(map.hunt) }],
    },
  ]
}
