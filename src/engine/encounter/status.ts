/** @file 在逻辑步和操作提交后比较状态。不对战斗事务中间的草稿、重复读取或重画发事件。 */
import type { BattleStatus } from '../combat.ts'
import type { Encounter } from '../encounter.ts'

type Side = 'enemy' | 'party'
type Effects = readonly Readonly<BattleStatus>[]
const empty: Effects = Object.freeze([])

/** @brief 一项临时效果的净变化。id 是效果 ID，unit 是敌人实例 ID、队员 ID 或缺省下标。 */
export interface BattleStatusDelta {
  readonly battle: Encounter
  readonly side: Side
  readonly index: number
  readonly unit: string
  readonly id: string
  readonly kind: 'add' | 'update' | 'remove'
  readonly previous?: Readonly<BattleStatus>
  readonly current?: Readonly<BattleStatus>
}

function same(a: Readonly<BattleStatus>, b: Readonly<BattleStatus>) {
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.turns === b.turns &&
    a.sustain === b.sustain &&
    a.attack === b.attack &&
    a.defense === b.defense &&
    a.regen === b.regen &&
    a.shield === b.shield &&
    a.harmful === b.harmful &&
    a.pause === b.pause &&
    a.awareness === b.awareness &&
    a.seal === b.seal
  )
}

export function matchingStatuses(a: Effects = empty, b: Effects = empty) {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false
  return true
}

export function freezeStatuses(list: Effects): Effects {
  return list.length ? Object.freeze(list.map((s) => Object.freeze({ ...s }))) : empty
}

/** @brief 冻结单位当前的临时效果。无效下标返回空表，查询没有副作用。 */
export function statusReadout(battle: Encounter, side: Side, index: number): Effects {
  const group = side === 'enemy' ? battle.combat.enemies : battle.combat.party
  return freezeStatuses(group[index]?.statuses ?? empty)
}
const sides: Side[] = ['party', 'enemy']

/** @internal 保留上次已提交快照。订阅启动时不会重放旧的施加事件。 */
export class StatusChanges {
  private readonly known: Record<Side, Effects[]> = { party: [], enemy: [] }
  private notifying = false
  publish(battle: Encounter) {
    if (this.notifying || battle.scope.disposed) return
    const { combat, events } = battle
    let changes: BattleStatusDelta[] | undefined
    for (const side of sides) {
      const group = side === 'party' ? combat.party : combat.enemies
      const known = this.known[side]
      for (let index = 0; index < group.length; index++) {
        const list = group[index].statuses
        const before = known[index] ?? empty
        if (matchingStatuses(before, list)) continue
        const after = (known[index] = freezeStatuses(list))
        if (!events.wants('battle:status')) continue
        const unit =
          side === 'enemy' ? combat.agents[index].id : (combat.party[index].id ?? String(index))
        const put = (
          id: string,
          previous?: Readonly<BattleStatus>,
          current?: Readonly<BattleStatus>,
        ) => {
          const kind = !previous ? 'add' : !current ? 'remove' : 'update'
          ;(changes ??= []).push(
            Object.freeze({ battle, side, index, unit, id, kind, previous, current }),
          )
        }
        for (const prior of before) if (!after.some((s) => s.id === prior.id)) put(prior.id, prior)
        for (const current of after) {
          const prior = before.find((s) => s.id === current.id)
          if (!prior || !same(prior, current)) put(current.id, prior, current)
        }
      }
    }
    if (!changes) return
    this.notifying = true
    try {
      for (const change of changes) {
        if (battle.scope.disposed) break
        events.emit('battle:status', change, change.id)
      }
    } finally {
      this.notifying = false
    }
  }
}
