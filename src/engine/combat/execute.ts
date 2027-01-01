import { synchronous } from '../events/diagnostics.ts'
import type { Text } from '../i18n.ts'
import type { ActionResult, BattleChange, Effect, Plan } from './model.ts'
import type { BattleDraft } from './roster.ts'
import { allyEffect, present, validateAct } from './rules.ts'
import { departureSeal, modifier, support } from './status.ts'
import { checkAct, memoryReader } from './condition.ts'
import { strike } from './strike.ts'

/** @brief 在草稿中结算一条指令，记录有序结果，失效目标不扣费。 */
export function execute(r: BattleDraft, plan: Plan, timing: number): ActionResult {
  const { actor, command, helpers, cost } = plan
  const hero = r.heroes[actor]
  const target = command.target
  const changes: BattleChange[] = []
  const report = (message: Text, paid = 0, gain = 0): ActionResult => {
    r.points -= paid
    return { plan, message, changes, cost: paid, gain }
  }
  const blocked = (reason: NonNullable<ActionResult['blocked']>, message: Text): ActionResult => ({
    ...report(message),
    blocked: reason,
  })
  if (command.kind === 'defend') {
    hero.defending = true
    const gain = r.rules.defendTP
    changes.push({ side: 'party', kind: 'defend', target: actor, amount: gain })
    return report({ key: 'log.defend', values: { hero: hero.name } }, 0, gain)
  }
  const skill = command.kind === 'magic' ? hero.skills[command.index] : undefined
  const item = command.kind === 'item' ? r.bag[command.index] : undefined
  const aid = item ?? (skill && allyEffect(skill.effect) ? skill.effect : undefined)
  if (aid) {
    const name = item?.name ?? skill!.name
    let used = !!(item?.tp && !item.reviveOnly && r.points < 100)
    r.heroes.forEach((h, i) => {
      if ((aid.all || i === target) && support(h, i, aid, changes)) used = true
    })
    if (!used) return blocked('full', { key: 'log.full', values: { hero: r.heroes[target].name } })
    if (item) item.count--
    const hp = changes.reduce((n, c) => n + c.amount, 0)
    const result: Text = hp
      ? { key: 'log.recover', values: { hero: aid.all ? '@log.party' : r.heroes[target].name, hp } }
      : { key: 'log.affect', values: { target: aid.all ? '@log.party' : r.heroes[target].name } }
    return report({ key: 'log.heal', values: { name, result } }, cost, item?.tp ?? 0)
  }

  const enemy = r.foes[target]
  const targets = skill?.effect.all
    ? r.foes.flatMap((e, i) => (present(e) ? [i] : []))
    : present(enemy)
      ? [target]
      : []
  if (!targets.length) return blocked('gone', { key: 'log.gone', values: { enemy: enemy.name } })
  if (command.kind === 'act') {
    const act = enemy.acts[command.index]
    if (!checkAct(r, actor, target, act))
      return blocked(
        'condition',
        act.lockedHint || { key: 'log.unavailable', values: { name: act.name } },
      )
  }
  const offering = command.kind === 'spare'
  const seal = offering ? departureSeal(enemy, 'spare') : undefined
  if (offering && !seal && enemy.mercy >= 100) {
    enemy.spared = true
    enemy.outcome = 'spared'
    changes.push({ side: 'enemy', target, kind: 'spared', amount: 0 })
    return report({ key: 'log.spare', values: { enemy: enemy.name, hero: hero.name } })
  }

  let name: Text = { key: 'log.attack', values: { hero: hero.name } }
  let message: Text | undefined
  let effect: Effect
  const quality = Number.isFinite(timing) ? Math.max(0, Math.min(1, timing)) : 0
  if (command.kind === 'act' || offering) {
    const act =
      command.kind === 'act'
        ? enemy.acts[command.index]
        : { name: '@cmd.spare', mercy: enemy.spareGain ?? 0, perform: enemy.onRefuse }
    name = act.name
    const result =
      act.perform?.(hero, enemy, {
        readMemory: memoryReader(r, target),
        data: command.data,
        target,
        round: r.round,
        actor,
        helpers,
        party: r.heroes,
        enemies: r.foes,
      }) ?? {}
    synchronous(result)
    validateAct(result, act.name)
    message = result.message
    effect = {
      mercy: result.mercy ?? act.mercy,
      damage: result.damage,
      status: result.status,
      dispel: result.dispel,
      fatigue: result.fatigue,
    }
    if (result.boostParty || result.healParty)
      r.heroes.forEach((h, i) =>
        support(h, i, { status: result.boostParty, heal: result.healParty }, changes),
      )
  } else if (skill) {
    name = skill.name
    effect = skill.effect
  } else {
    const attack = Math.max(0, hero.attack + modifier(hero, 'attack'))
    effect = { damage: Math.round(attack * quality) }
  }
  if (effect.pacify) {
    const tired = targets.filter((i) => r.foes[i].tired)
    if (!tired.length) return blocked('awake', { key: 'log.awake', values: { enemy: enemy.name } })
    if (tired.every((i) => departureSeal(r.foes[i], 'pacify'))) {
      const foe = r.foes[tired[0]]
      return blocked('sealed', {
        key: 'log.sealed',
        values: { enemy: foe.name, reason: departureSeal(foe, 'pacify')!.name },
      })
    }
  }
  for (const i of targets) {
    const reaction = strike(r, plan, i, quality, effect, changes)
    message ??= reaction
  }
  if (skill && effect.dispel && !changes.length)
    return blocked('no-effect', { key: 'log.noEffect', values: { name: skill.name } })
  const hits = changes.filter((c) => c.kind === 'damage')
  const gain =
    r.rules.attackTP && command.kind === 'attack' && hits.length
      ? typeof r.rules.attackTP === 'number'
        ? r.rules.attackTP
        : r.rules.darkness
          ? 1 + Math.round(quality)
          : 2 + Math.round(4 * quality)
      : 0
  if (targets.length > 1)
    message = { key: 'log.area', values: { name, count: new Set(changes.map((c) => c.target)).size } }
  if (offering && !message && !hits.length) {
    const amount = changes.find((c) => c.kind === 'mercy')?.amount
    message = amount
      ? { key: 'log.consider', values: { enemy: enemy.name, amount } }
      : seal && departureSeal(enemy, 'spare')
        ? { key: 'log.sealed', values: { enemy: enemy.name, reason: seal.name } }
        : { key: 'log.refuse', values: { enemy: enemy.name } }
  }
  if (!message) {
    const dealt = hits.reduce((sum, c) => sum + c.amount, 0)
    message = {
      key: 'log.outcome',
      values: {
        name,
        enemy: enemy.name,
        damage: effect.damage !== undefined ? ' -' + dealt + ' HP' : '',
        mercy: effect.mercy ? { key: 'log.mercy', values: { amount: enemy.mercy } } : '',
      },
    }
  }
  const result = report(message, cost, gain)
  if (command.kind === 'act' && enemy.acts[command.index].id) result.act = enemy.acts[command.index].id
  return result
}
