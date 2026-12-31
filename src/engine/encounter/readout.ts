/** @file 战斗读数。只依赖战斗逻辑，画布、无障碍界面和插件可以读取同一组值。 */
import type { Encounter } from '../encounter.ts'
import { VitalsChanges } from './vitals.ts'
import { MenuPages } from './menu-page.ts'
import { MenuChanges } from './menu-change.ts'
import { StatusChanges, freezeStatuses, matchingStatuses } from './status.ts'
import type { Command, BattleStatus } from '../combat.ts'
import type { Option } from './model.ts'

/** @brief total 为已结算总量，available 为逐条应用预留和即时收入后的余额，cost 只预览，单位为百分比。 */
export interface TensionReadout {
  readonly total: number
  readonly available: number
  readonly cost: number
  readonly darkness: boolean
}

/** @brief 选敌或选队友的瞬时状态。index 始终指向原阵列。敌人用实例 ID，队员用原下标字符串。 */
export interface TargetReadout {
  readonly side: 'enemy' | 'party'
  readonly id: string
  readonly index: number
  readonly actor: number
  readonly action: Command['kind']
  readonly hp: number
  readonly maxHp: number
  readonly mercy?: number
  readonly tired?: boolean
  /** @brief 当前阶段最低生命和最高饶恕值。无阶段限制时省略。 */
  readonly hpFloor?: number
  readonly mercyCap?: number
  /** @brief 仅多阶段目标具备。stage 从 0 开始，末阶段也有完成回合计数。 */
  readonly stage?: number
  readonly phases?: number
  readonly stageTurns?: number
  /** @brief 满足路线条件最早需要的回合和自动过关时限。末阶段省略，未设时限则省略 phaseLimit。 */
  readonly phaseMinimum?: number
  readonly phaseLimit?: number
  /** @brief 当前状态快照。无临时效果时省略。 */
  readonly statuses?: readonly Readonly<BattleStatus>[]
}

/** @brief 只在有消费明细的页面读选项，避免为了查询 TP 而执行作者的根菜单函数。 */
export function tensionReadout(battle: Encounter): TensionReadout {
  const { combat, stage } = battle
  const cost = stage === 'detail' || stage === 'target' ? battle.options[battle.cursor]?.cost : 0
  return Object.freeze({
    total: combat.tp,
    available: combat.availableTP,
    cost: cost ?? 0,
    darkness: combat.darkness,
  })
}

/** @brief 可传入任意目标行，也可省略并读取光标所指行。没有目标时返回 undefined。 */
export function targetReadout(battle: Encounter, option?: Option): TargetReadout | undefined {
  const action = battle.targetAction
  if (!action) return
  const row = option ?? battle.options[battle.cursor]
  if (!row?.side) return
  const { side, id: index } = row
  const { actor, party, enemies, agents } = battle.combat
  const enemy = side === 'enemy' ? enemies[index] : undefined
  const unit = side === 'party' ? party[index] : enemy
  if (!unit) return
  const { hp, maxHp } = unit
  const gate = enemy?.gates?.[enemy.stage]
  const id = enemy ? agents[index].id : String(index)
  return Object.freeze({
    side,
    id,
    index,
    actor,
    action,
    hp,
    maxHp,
    ...(unit.statuses.length && { statuses: freezeStatuses(unit.statuses) }),
    ...(enemy?.gates?.length && {
      stage: enemy.stage,
      phases: enemy.gates.length + 1,
      stageTurns: enemy.stageTurns,
    }),
    ...(gate && {
      hpFloor: gate.hp,
      mercyCap: gate.mercy,
      phaseMinimum: gate.rounds ?? 1,
      ...(gate.timeout !== undefined && { phaseLimit: gate.timeout }),
    }),
    ...(enemy && { mercy: enemy.mercy, tired: enemy.tired }),
  })
}

function same<T extends object>(a: T | undefined, b: T | undefined): boolean {
  if (!a || !b) return a === b
  for (const k in a) if (k !== 'statuses' && a[k] !== b[k]) return false
  for (const k in b) if (k !== 'statuses' && !(k in a)) return false
  return true
}

/** @brief 在操作完成后发布差值。先存快照再通知，监听器可在回调中改变选项或离开。 */
export class Readouts {
  private readonly pages = new MenuPages()
  private readonly menu = new MenuChanges()
  private readonly vitals = new VitalsChanges()
  private readonly changes = new StatusChanges()
  private tension?: TensionReadout
  private target?: TargetReadout
  publish(battle: Encounter) {
    if (battle.scope.disposed) return
    this.menu.publish(battle)
    if (battle.scope.disposed) return
    this.pages.publish(battle)
    if (battle.scope.disposed) return
    this.changes.publish(battle)
    if (battle.scope.disposed) return
    this.vitals.publish(battle)
    if (battle.scope.disposed) return
    const { events } = battle
    const previous = this.tension
    const { combat, stage } = battle
    if (
      !previous ||
      previous.cost ||
      stage === 'target' ||
      stage === 'detail' ||
      previous.total !== combat.tp ||
      previous.available !== combat.availableTP ||
      previous.darkness !== combat.darkness
    ) {
      const current = tensionReadout(battle)
      if (!same(previous, current)) {
        this.tension = current
        if (events.wants('battle:tp')) events.emit('battle:tp', { battle, previous, current }, battle.id)
      }
    }
    if (battle.scope.disposed || (!this.target && battle.stage !== 'target')) return
    const before = this.target
    const current = targetReadout(battle)
    if (same(before, current) && matchingStatuses(before?.statuses, current?.statuses)) return
    this.target = current
    events.emit('menu:target', { battle, previous: before, current }, current?.id ?? before?.id)
  }
}
