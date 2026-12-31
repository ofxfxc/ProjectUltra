/** @file 追踪全阵营已提交的生存、行动与离场读数。对焦、重画和试算都不会触发更新。 */
import type { EnemyState, HeroState, Resolution } from '../combat.ts'
import type { Encounter } from '../encounter.ts'
import { present } from '../combat/rules.ts'

interface UnitVitals {
  readonly unit: string
  readonly index: number
  readonly hp: number
  readonly maxHp: number
  readonly shield: number
  readonly reserve: boolean
  /** @brief 非候补、未倒地且未离场。可复活的倒地队员也会返回 false。 */
  readonly present: boolean
}

/** @brief 单个实例的不可变逻辑读数。队员读倒地和防御，敌人读饶恕、疲惫、阶段与离场结局。 */
export type VitalsReadout = UnitVitals &
  (
    | { readonly side: 'party'; readonly down: number; readonly defending: boolean }
    | {
        readonly side: 'enemy'
        readonly mercy: number
        readonly tired: boolean
        readonly stage: number
        readonly outcome?: Resolution
      }
  )

/** @brief 同一单位在两个提交点之间的差值。增援首次追加时没有 previous。 */
export interface VitalsChange {
  readonly battle: Encounter
  readonly previous?: VitalsReadout
  readonly current: VitalsReadout
}

type Side = VitalsReadout['side']

function read(
  unit: Readonly<HeroState> | Readonly<EnemyState>,
  index: number,
  id: string,
  prior?: VitalsReadout,
): VitalsReadout {
  let shield = 0
  for (const s of unit.statuses) shield += s.shield ?? 0
  const { hp, maxHp } = unit
  const reserve = !!unit.reserve
  const here = 'spared' in unit ? present(unit) : !reserve && hp > 0
  if (
    prior &&
    prior.unit === id &&
    prior.hp === hp &&
    prior.maxHp === maxHp &&
    prior.shield === shield &&
    prior.reserve === reserve &&
    prior.present === here
  ) {
    if ('spared' in unit) {
      if (
        prior.side === 'enemy' &&
        prior.mercy === unit.mercy &&
        prior.tired === unit.tired &&
        prior.stage === unit.stage &&
        prior.outcome === unit.outcome
      )
        return prior
    } else if (prior.side === 'party' && prior.down === unit.down && prior.defending === unit.defending)
      return prior
  }
  const base = { unit: id, index, hp, maxHp, shield, reserve, present: here }
  if ('spared' in unit) {
    const { mercy, tired, stage, outcome } = unit
    return Object.freeze({ ...base, side: 'enemy', mercy, tired, stage, ...(outcome && { outcome }) })
  }
  return Object.freeze({ ...base, side: 'party', down: unit.down, defending: unit.defending })
}

function at({ combat }: Encounter, side: Side, index: number, prior?: VitalsReadout) {
  if (side === 'enemy') {
    const foe = combat.enemies[index]
    return foe && read(foe, index, combat.agents[index].id, prior)
  }
  const hero = combat.party[index]
  return hero && read(hero, index, hero.id ?? String(index), prior)
}

/** @brief 查询战斗的真实逻辑值，动画播放中可能领先于画面。原阵列下标无效时返回 undefined。 */
export function vitalsReadout(battle: Encounter, side: Side, index: number): VitalsReadout | undefined {
  if (!Number.isInteger(index) || index < 0) return
  return at(battle, side, index)
}

const sides: readonly Side[] = ['party', 'enemy']

/** @internal 首次读取仅建基线。先收集再派发，回调中的修改留到下一个提交点。 */
export class VitalsChanges {
  private readonly last: Record<Side, VitalsReadout[]> = { party: [], enemy: [] }
  private notifying = false
  private ready = false
  publish(battle: Encounter) {
    if (this.notifying || battle.scope.disposed) return
    const { events, combat } = battle
    const track = this.ready && events.wants('battle:vitals')
    let changes: VitalsChange[] | undefined
    for (const side of sides) {
      const last = this.last[side]
      const count = side === 'party' ? combat.party.length : combat.enemies.length
      for (let i = 0; i < count; i++) {
        const previous = last[i]
        const current = at(battle, side, i, previous)!
        if (previous === current) continue
        last[i] = current
        if (track) (changes ??= []).push(Object.freeze({ battle, previous, current }))
      }
    }
    this.ready = true
    if (!changes) return
    this.notifying = true
    try {
      for (const change of changes) {
        if (battle.scope.disposed) break
        events.emit('battle:vitals', change, change.current.unit)
      }
    } finally {
      this.notifying = false
    }
  }
}
