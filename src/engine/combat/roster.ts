import type { Enemy, EnemyState, Hero, HeroState, Item } from './model.ts'

export function integer(n: number, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= min && n <= max
}

export function requireStat(valid: boolean, field: string) {
  if (!valid) throw new RangeError('无效战斗配置：' + field)
}

export function present(enemy: EnemyState) {
  return enemy.hp > 0 && !enemy.spared
}

function createHero(hero: Hero): HeroState {
  const maxHp = hero.maxHp ?? hero.hp
  requireStat(
    integer(maxHp, 1) &&
      integer(hero.hp, 0, maxHp) &&
      integer(hero.attack) &&
      integer(hero.defense ?? 0),
    hero.name,
  )
  const skills = hero.skills.map((skill) => {
    const { damage, heal, mercy } = skill.effect
    const validTarget =
      heal !== undefined
        ? damage === undefined && mercy === undefined && integer(heal, 1)
        : integer(damage ?? 0) && integer(mercy ?? 0) && !!(damage || mercy)
    requireStat(integer(skill.cost, 0, 100) && validTarget, skill.name)
    return { ...skill, effect: { ...skill.effect } }
  })
  return { ...hero, skills, maxHp, defending: false }
}

/** @brief 单场战斗持有的可变数据。初始化时复制配置，跨场战斗互不污染。 */
export class Roster {
  readonly heroes: HeroState[]
  readonly foes: EnemyState[]
  readonly bag: Item[]
  points: number
  round = 0

  constructor(party: readonly Hero[], enemies: readonly Enemy[], items: readonly Item[], tp: number) {
    requireStat(party.length > 0 && enemies.length > 0, '双方都必须有成员')
    requireStat(integer(tp, 0, 100), 'TP')
    this.points = tp
    this.heroes = party.map(createHero)
    this.foes = enemies.map((enemy) => {
      requireStat(integer(enemy.hp, 1), enemy.name)
      const acts = enemy.acts.map((act) => {
        requireStat(integer(act.mercy), act.name)
        requireStat(integer(act.cost ?? 0, 0, 100), act.name)
        return { ...act, helpers: act.helpers && act.helpers !== 'all' ? [...act.helpers] : act.helpers }
      })
      return { ...enemy, acts, maxHp: enemy.hp, mercy: 0, spared: false }
    })
    this.bag = items.map((item) => {
      requireStat(integer(item.count) && integer(item.heal, 1), item.name)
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
  canHeal(target: number) {
    const hero = this.heroes[target]
    return !!hero && hero.hp < hero.maxHp
  }
}
