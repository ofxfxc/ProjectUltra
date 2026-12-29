import type { Text } from '../i18n.ts'
import type { Plan } from './model.ts'
import { integer, present, requireStat, type Roster } from './roster.ts'

function heal(r: Roster, target: number, amount: number) {
  const hero = r.heroes[target]
  const gain = Math.min(amount, hero.maxHp - hero.hp)
  hero.hp += gain
  return { key: 'log.recover', values: { hero: hero.name, hp: gain } }
}

export function execute(r: Roster, { actor, command, helpers, cost }: Plan, timing: number): Text {
  const hero = r.heroes[actor]
  const target = command.target
  if (command.kind === 'defend') {
    hero.defending = true
    return { key: 'log.defend', values: { hero: hero.name } }
  }
  const skill = command.kind === 'magic' ? hero.skills[command.index] : undefined
  if (command.kind === 'item' || skill?.effect.heal) {
    if (!r.canHeal(target)) return { key: 'log.full', values: { hero: r.heroes[target].name } }
    if (command.kind === 'item') {
      const item = r.bag[command.index]
      item.count--
      return { key: 'log.heal', values: { name: item.name, result: heal(r, target, item.heal) } }
    }
    if (skill?.effect.heal) {
      r.points -= skill.cost
      return {
        key: 'log.heal',
        values: { name: skill.name, result: heal(r, target, skill.effect.heal) },
      }
    }
  }

  const enemy = r.foes[target]
  if (!present(enemy)) return { key: 'log.gone', values: { enemy: enemy.name } }
  if (command.kind === 'spare') {
    if (enemy.mercy < 100) return { key: 'log.refuse', values: { enemy: enemy.name } }
    enemy.spared = true
    return { key: 'log.spare', values: { enemy: enemy.name, hero: hero.name } }
  }
  let name: Text = { key: 'log.attack', values: { hero: hero.name } }
  let damage = 0
  let mercy = 0
  let message: Text | undefined
  if (command.kind === 'act') {
    const act = enemy.acts[command.index]
    name = act.name
    const effect = act.perform?.(hero, enemy, {
      round: r.round,
      actor,
      helpers,
      party: r.heroes,
      enemies: r.foes,
    })
    mercy = effect?.mercy ?? act.mercy
    damage = effect?.damage ?? 0
    message = effect?.message
    requireStat(integer(mercy) && integer(damage), act.name)
    r.points -= cost
  } else if (skill) {
    r.points -= skill.cost
    name = skill.name
    damage = skill.effect.damage ?? 0
    mercy = skill.effect.mercy ?? 0
  } else {
    const quality = Number.isFinite(timing) ? Math.max(0, Math.min(1, timing)) : 0
    damage = Math.round(hero.attack * quality)
  }
  const dealt = Math.min(enemy.hp, damage)
  enemy.hp -= dealt
  enemy.mercy = Math.min(100, enemy.mercy + mercy)
  if (message) return message
  return {
    key: 'log.outcome',
    values: {
      name,
      enemy: enemy.name,
      damage: damage || !mercy ? ' -' + dealt + ' HP' : '',
      mercy: mercy ? { key: 'log.mercy', values: { amount: enemy.mercy } } : '',
    },
  }
}
