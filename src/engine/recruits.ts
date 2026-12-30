/** @file 只在剧情战胜后结算的招募与离场记录。训练遭遇不修改游戏进度。 */
import type { EnemyState, Resolution } from './combat.ts'
import type { World } from './world.ts'

/** @brief 使用物种 ID 关联多场战斗，不依赖敌人在当前语言下的名字。 */
export interface Recruit {
  name: string
  /** @brief 需要饶恕或安抚多少个同类。 */
  need: number
  /** @brief 招募后的图鉴说明。 */
  note?: string
  /** @brief 战胜后仍可招募。默认一旦击败或冻结一个同类就永久失去招募资格。 */
  forgiving?: boolean
}

/** @brief 项目的物种图鉴，以敌人的招募 ID 索引。 */
export type Recruits = Readonly<Record<string, Recruit>>
/** @brief 已知物种的结算统计；数值为本周目的累计结果。 */
export interface RecruitEntry extends Recruit, Record<Resolution, number> {
  id: string
  count: number
  state: 'unknown' | 'met' | 'joined' | 'lost'
}

function line(world: World, id: string, spec: Recruit): RecruitEntry {
  const prefix = 'recruit.' + id + '.'
  const spared = world.value(prefix + 'spared'),
    pacified = world.value(prefix + 'pacified')
  const frozen = world.value(prefix + 'frozen'),
    defeated = world.value(prefix + 'defeated')
  const lost = !spec.forgiving && frozen + defeated > 0
  const count = spared + pacified
  return {
    ...spec,
    id,
    spared,
    pacified,
    frozen,
    defeated,
    count,
    state: lost
      ? 'lost'
      : count >= spec.need
        ? 'joined'
        : count + frozen + defeated > 0
          ? 'met'
          : 'unknown',
  }
}

/** @brief 读取名册。返回独立快照，外部修改不会改变进度。 */
export function recruits(world: World, book: Recruits = {}): RecruitEntry[] {
  return Object.entries(book).map(([key, spec]) => line(world, key, spec))
}

export function validateRecruits(book: Recruits = {}) {
  for (const [id, spec] of Object.entries(book)) {
    if (!id || !Number.isSafeInteger(spec.need) || spec.need < 1)
      throw new RangeError('无效的招募门槛 ' + id)
  }
}

export function victory(world: World, enemies: readonly Readonly<EnemyState>[], book: Recruits = {}) {
  const changed = new Set<string>()
  const count: Record<Resolution, number> = { spared: 0, pacified: 0, frozen: 0, defeated: 0 }
  for (const e of enemies) {
    const outcome = e.outcome ?? (e.spared ? 'spared' : 'defeated')
    count[outcome]++
    if (!e.recruit || !Object.hasOwn(book, e.recruit)) continue
    changed.add(e.recruit)
    world.record({ add: { ['recruit.' + e.recruit + '.' + outcome]: 1 } })
  }
  const add: Record<string, number> = { 'battle.wins': 1 }
  for (const [key, n] of Object.entries(count)) if (n) add['battle.' + key] = n
  world.record({ add })
  for (const id of changed) {
    const { state } = line(world, id, book[id])
    if (state === 'joined') world.record({ set: 'joined.' + id })
    if (state === 'lost') world.record({ clear: 'joined.' + id, set: 'lost.' + id })
  }
  return { frozen: count.frozen > 0, pacified: count.pacified > 0 }
}
