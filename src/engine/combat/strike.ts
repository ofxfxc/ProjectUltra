import { synchronous } from '../events/diagnostics.ts'
import type { Text } from '../i18n.ts'
import type { BattleChange, Effect, Plan } from './model.ts'
import type { BattleDraft } from './roster.ts'
import { integer, present, requireStat } from './rules.ts'
import { absorb, addStatus, checkTired, modifier, departureSeal, removeStatus } from './status.ts'

/** @brief 结算一个敌人，依次判定安眠、闪避、攻防、护盾、阶段锁和疲劳。 */
export function strike(
  r: BattleDraft,
  plan: Plan,
  index: number,
  quality: number,
  effect: Effect,
  changes: BattleChange[],
): Text | undefined {
  const e = r.foes[index]
  if (!present(e)) return
  const log = (kind: BattleChange['kind'], amount = 0) =>
    changes.push({ side: 'enemy', kind, amount, target: index })
  if (effect.pacify) {
    if (!e.tired || departureSeal(e, 'pacify')) return
    e.outcome = 'pacified'
    e.spared = true
    log('pacified')
    return { key: 'log.pacify', values: { enemy: e.name } }
  }
  const gate = e.gates?.[e.stage]
  let message: Text | undefined
  if (effect.damage !== undefined) {
    const attacker = r.heroes[plan.actor]
    if (plan.command.kind === 'attack' && !quality) {
      log('miss')
      return { key: 'log.miss', values: { hero: attacker.name } }
    }
    const power =
      effect.damage > 0 ? Math.max(1, effect.damage - (e.defense ?? 0) - modifier(e, 'defense')) : 0
    const reaction = e.react?.({
      target: e,
      attacker,
      plan,
      quality,
      power,
      round: r.round,
      element: effect.element,
    })
    synchronous(reaction)
    if (reaction?.dodge) {
      log('dodge')
      return reaction.message ?? { key: 'log.dodge', values: { enemy: e.name } }
    }
    message = reaction?.message
    const incoming = reaction?.power ?? power
    requireStat(integer(incoming), e.name)
    const taken = absorb(e, incoming)
    if (taken < incoming) log('shield', incoming - taken)
    const amount = Math.min(e.hp - (gate?.hp ?? 0), taken)
    e.hp -= amount
    if (amount) log('damage', amount)
    else if (taken === incoming) log('shield')
    if (!e.hp) {
      e.outcome = effect.freeze ? 'frozen' : 'defeated'
      log(e.outcome)
      return message ?? (effect.freeze ? { key: 'log.freeze', values: { enemy: e.name } } : undefined)
    }
  }
  if (effect.mercy) {
    const value = Math.min(gate?.mercy ?? 100, e.mercy + effect.mercy)
    log('mercy', value - e.mercy)
    e.mercy = value
  }
  if (effect.status || effect.dispel) {
    const before = !!departureSeal(e, 'spare')
    const removed = removeStatus(e, effect.dispel)
    if (effect.status) addStatus(e, effect.status)
    if (removed || effect.status) {
      log('status')
      if (before !== !!departureSeal(e, 'spare')) changes[changes.length - 1].toggledSpare = true
    }
  }
  if (effect.fatigue) e.fatigue = Math.min(e.fatigueLimit ?? 100, e.fatigue + effect.fatigue)
  checkTired(e, index, changes)
  return message
}
