import { combineGraze } from '../arena/bonuses.ts'
import type { BattleRules, Enemy, EnemyState, Hero, HeroState, Item } from './model.ts'
import { canTire, refreshTired } from './status.ts'
import { readSequence } from './sequence.ts'
import { integer, requireStat, validateEffect, validateStatus } from './rules.ts'

export function createHero(hero: Hero): HeroState {
  requireStat(hero.reserve === undefined || typeof hero.reserve === 'boolean', hero.name)
  const maxHp = hero.maxHp ?? hero.hp
  requireStat(
    integer(maxHp, 1) &&
      integer(hero.hp, 0, maxHp) &&
      integer(hero.attack) &&
      integer(hero.defense ?? 0),
    hero.name,
  )
  const skills = hero.skills.map((skill) => {
    requireStat(integer(skill.cost, 0, 100), skill.name)
    validateEffect(skill.effect, skill.name)
    const effect = { ...skill.effect }
    if (effect.status) effect.status = { ...effect.status }
    return { ...skill, effect }
  })
  if (hero.grazeBonus !== undefined) hero = { ...hero, grazeBonus: combineGraze(hero.grazeBonus) }
  return { ...hero, skills, maxHp, defending: false, down: 0, statuses: [] }
}

export function createEnemy(enemy: Enemy): EnemyState {
  requireStat(enemy.reserve === undefined || typeof enemy.reserve === 'boolean', enemy.name)
  requireStat(
    integer(enemy.hp, 1) &&
      Number.isSafeInteger(enemy.defense ?? 0) &&
      integer(enemy.fatigueLimit ?? 100, 1) &&
      (enemy.spareGain === undefined || integer(enemy.spareGain, 0, 100)) &&
      (enemy.onRefuse === undefined || typeof enemy.onRefuse === 'function'),
    enemy.name,
  )
  requireStat(enemy.openingStatuses === undefined || Array.isArray(enemy.openingStatuses), enemy.name)
  const seen = new Set<string>()
  const statuses = (enemy.openingStatuses ?? []).map((effect) => {
    validateStatus(effect)
    requireStat(!seen.has(effect.id), effect.id)
    seen.add(effect.id)
    return { ...effect }
  })
  const t = enemy.tiredAt ?? 0.5
  requireStat(t === false || (Number.isFinite(t) && t >= 0 && t <= 1), enemy.name)
  let hp = enemy.hp,
    mercy = 0
  requireStat(enemy.gates === undefined || Array.isArray(enemy.gates), enemy.name)
  const gates = enemy.gates?.map((g) => {
    requireStat(g !== null && typeof g === 'object', enemy.name)
    requireStat(
      integer(g.hp, 1, hp - 1) &&
        integer(g.mercy, mercy + 1, 99) &&
        (g.rounds === undefined || integer(g.rounds, 1)) &&
        (g.timeout === undefined || integer(g.timeout, g.rounds ?? 1)) &&
        (g.dispel === undefined || (typeof g.dispel === 'string' && !!g.dispel.trim())) &&
        (g.name === undefined || typeof g.name === 'string'),
      enemy.name,
    )
    hp = g.hp
    mercy = g.mercy
    if (g.status !== undefined) {
      requireStat(g.status !== null && typeof g.status === 'object', enemy.name)
      validateStatus(g.status)
    }
    return { ...g, ...(g.status && { status: { ...g.status } }) }
  })
  const labels = new Set<string>()
  const acts = enemy.acts.map((act) => {
    if (act.id !== undefined) {
      requireStat(typeof act.id === 'string' && !!act.id.trim() && !labels.has(act.id), act.name)
      labels.add(act.id)
    }
    requireStat(integer(act.mercy), act.name)
    requireStat(act.when === undefined || typeof act.when === 'function', act.name)
    requireStat(
      act.lockedHint === undefined || (typeof act.lockedHint === 'string' && !!act.lockedHint.trim()),
      act.name,
    )
    requireStat(integer(act.cost ?? 0, 0, 100), act.name)
    return { ...act, helpers: act.helpers && act.helpers !== 'all' ? [...act.helpers] : act.helpers }
  })
  const result: EnemyState = {
    ...enemy,
    gates,
    acts,
    maxHp: enemy.hp,
    mercy: 0,
    spared: false,
    stage: 0,
    stageTurns: 0,
    tired: false,
    fatigue: 0,
    ...(enemy.openingStatuses && { openingStatuses: statuses.map((s) => ({ ...s })) }),
    statuses,
  }
  const o = enemy.opening
  if (o !== undefined) {
    requireStat(o !== null && typeof o === 'object' && !Array.isArray(o), enemy.name)
    const { stage = 0, stageTurns = 0, hp = enemy.hp, mercy = 0, fatigue = 0 } = o
    requireStat(integer(stage, 0, gates?.length ?? 0), enemy.name + '.stage')
    const gate = gates?.[stage]
    requireStat(
      integer(stageTurns) && (gate?.timeout === undefined || stageTurns < gate.timeout),
      enemy.name + '.stageTurns',
    )
    requireStat(integer(hp, gate?.hp ?? 1, enemy.hp), enemy.name + '.hp')
    requireStat(integer(mercy, 0, gate?.mercy ?? 100), enemy.name + '.mercy')
    requireStat(integer(fatigue, 0, enemy.fatigueLimit ?? 100), enemy.name + '.fatigue')
    Object.assign(result, { opening: { ...o }, stage, stageTurns, hp, mercy, fatigue })
    if (canTire(result)) result.exhausted = true
  }
  refreshTired(result)
  return result
}

type ResolvedRules = Readonly<BattleRules & Required<Pick<BattleRules, 'defendTP' | 'hitTP'>>>

/** @brief 仅暴露结算时可读写的数值与成员，不提供控制流入口。 */
export interface BattleDraft {
  heroes: HeroState[]
  foes: EnemyState[]
  bag: Item[]
  round: number
  points: number
  rules: ResolvedRules
}

/** @brief 单场战斗持有的可变数据。初始化时复制配置，跨场战斗互不污染。 */
export class Roster {
  readonly heroes: HeroState[]
  readonly foes: EnemyState[]
  readonly bag: Item[]
  points: number
  round = 0
  readonly rules: ResolvedRules

  constructor(
    party: readonly Hero[],
    enemies: readonly Enemy[],
    items: readonly Item[],
    tp: number,
    rules: BattleRules,
  ) {
    requireStat(party.length > 0 && enemies.length > 0, '双方都必须有成员')
    requireStat(integer(tp, 0, 100), 'TP')
    this.points = tp
    requireStat(integer(rules.downTurns ?? 0), 'downTurns')
    requireStat(
      integer(rules.defendTP ?? 16, 0, 100) &&
        integer(rules.hitTP ?? 2, 0, 100) &&
        (rules.attackTP === undefined ||
          typeof rules.attackTP === 'boolean' ||
          integer(rules.attackTP, 0, 100)) &&
        (rules.immediateTP === undefined || typeof rules.immediateTP === 'boolean'),
      'TP rules',
    )
    requireStat(rules.darkness === undefined || typeof rules.darkness === 'boolean', 'darkness')
    this.rules = {
      ...rules,
      ...(rules.defer === undefined ? {} : { defer: readSequence(rules.defer) }),
      defendTP: rules.defendTP ?? (rules.darkness ? 2 : 16),
      hitTP: rules.hitTP ?? 2,
    }
    this.heroes = party.map(createHero)
    for (const h of this.heroes) if (!h.hp) h.down = rules.downTurns ?? 0
    this.foes = enemies.map(createEnemy)
    requireStat(
      this.foes.some((e) => !e.reserve),
      '至少一位敌人上场',
    )
    requireStat(
      this.heroes.some((h) => !h.reserve),
      '至少一名队员上场',
    )
    this.bag = items.map((item) => {
      requireStat(
        integer(item.count) &&
          integer(item.heal) &&
          integer(item.tp ?? 0, 0, 100) &&
          !!(item.heal || item.tp || item.cleanse) &&
          (!item.reviveOnly || item.heal > 0),
        item.name,
      )
      return { ...item }
    })

    const ids = this.heroes.flatMap((h) => (h.id === undefined ? [] : [h.id]))
    requireStat(
      ids.every((id) => typeof id === 'string' && id.length > 0) && new Set(ids).size === ids.length,
      '重复或空的成员 ID',
    )
  }
  member(ref: string | number) {
    if (typeof ref === 'string') return this.heroes.findIndex((h) => h.id === ref)
    return integer(ref, 0, this.heroes.length - 1) ? ref : -1
  }
  /** @brief 只复制结算会改写的成员、状态和物品。事务结束前任何改动都留在副本内。 */
  fork(): BattleDraft {
    return {
      heroes: this.heroes.map((h) => ({ ...h, statuses: h.statuses.map((s) => ({ ...s })) })),
      foes: this.foes.map((e) => ({ ...e, statuses: e.statuses.map((s) => ({ ...s })) })),
      bag: this.bag.map((i) => ({ ...i })),
      round: this.round,
      points: this.points,
      rules: this.rules,
    }
  }

  /** @brief 在草稿中运行整轮指令。脚本返回非法数据时不留下半轮伤害或道具消耗。 */
  transact<T>(fn: (draft: BattleDraft) => T) {
    const draft = this.fork()
    const result = fn(draft)
    draft.heroes.forEach((h, i) => Object.assign(this.heroes[i], h))
    draft.foes.forEach((e, i) => Object.assign(this.foes[i], e))
    draft.bag.forEach((item, i) => Object.assign(this.bag[i], item))
    this.points = draft.points
    return result
  }
}
