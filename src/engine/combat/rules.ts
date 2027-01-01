import type { ActEffect, BattleStatus, Effect, EnemyState, HeroState, Item } from './model.ts'

export function integer(n: number, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= min && n <= max
}
export function requireStat(valid: boolean, field: string) {
  if (!valid) throw new RangeError('无效战斗配置：' + field)
}

/** @brief 探索回复量。仅消耗品参与治疗。 */
export function fieldHealing(item: Readonly<Item>) {
  return item.kind === 'key' || item.kind === 'material' ? 0 : (item.fieldHeal ?? item.heal)
}
/** @brief 战斗菜单与战斗指令校验采用相同的可用目录。 */
export function battleItem(item: Readonly<Item>) {
  return item.kind !== 'key' && item.kind !== 'material' && !!(item.heal || item.tp || item.cleanse)
}

/** @brief 探索与战斗使用同一套物品目录校验。 */
export function copyItem(item: Item): Item {
  requireStat(
    integer(item.count) &&
      (item.pocketOnly === undefined || typeof item.pocketOnly === 'boolean') &&
      (item.hint === undefined || typeof item.hint === 'string') &&
      integer(item.heal) &&
      (item.fieldHeal === undefined || integer(item.fieldHeal)) &&
      integer(item.tp ?? 0, 0, 100) &&
      (item.kind === 'key' || item.kind === 'material'
        ? item.fieldHeal === undefined &&
          !item.heal &&
          !item.tp &&
          !item.cleanse &&
          !item.reviveOnly &&
          (item.kind !== 'material' || !item.all)
        : (item.kind === undefined || item.kind === 'supply') &&
          (battleItem(item) || fieldHealing(item) > 0)) &&
      (!item.reviveOnly || item.heal > 0 || (!battleItem(item) && fieldHealing(item) > 0)),
    item.name,
  )
  return { ...item }
}

export function present(enemy: Readonly<EnemyState>) {
  return !enemy.reserve && enemy.hp > 0 && !enemy.spared
}

/** @brief 判断法术菜单应该列出哪一方的目标。 */
export function allyEffect(effect: Effect) {
  return !!(effect.heal || effect.ally || effect.cleanse)
}

/** @brief 支援指令是否有实际目标。倒下成员可以通过恢复复活。 */
export function canSupport(h: Readonly<HeroState>, effect: Effect & Pick<Item, 'reviveOnly'>) {
  if (h.reserve) return false
  if (effect.reviveOnly && h.hp) return false
  return !!(
    (effect.heal && h.hp < h.maxHp) ||
    (h.hp && effect.status) ||
    ('dispel' in effect && effect.dispel && h.statuses.some((s) => s.id === effect.dispel)) ||
    (effect.cleanse && h.statuses.some((s) => s.harmful))
  )
}

export function validateStatus(s: Readonly<BattleStatus>) {
  requireStat(!!s && typeof s === 'object', 'status')
  requireStat(
    typeof s.id === 'string' &&
      s.id.length > 0 &&
      typeof s.name === 'string' &&
      s.name.length > 0 &&
      (s.seal === undefined || s.seal === 'spare' || s.seal === 'pacify' || s.seal === 'peace') &&
      integer(s.turns, 1) &&
      (s.awareness === undefined || s.awareness === 'awake' || s.awareness === 'tired') &&
      (s.pause === undefined || typeof s.pause === 'boolean') &&
      (s.harmful === undefined || typeof s.harmful === 'boolean') &&
      (s.sustain === undefined || typeof s.sustain === 'boolean') &&
      integer(s.shield ?? 0) &&
      [s.defense, s.attack, s.regen].every((n) => Number.isSafeInteger(n ?? 0)),
    s.id,
  )
}
export function validateAct(e: ActEffect, name: string) {
  requireStat(
    (e.dispel === undefined || (typeof e.dispel === 'string' && e.dispel.length > 0)) &&
      [e.mercy, e.damage, e.healParty, e.fatigue].every((n) => integer(n ?? 0)),
    name,
  )
  if (e.status) validateStatus(e.status)
  if (e.boostParty) validateStatus(e.boostParty)
}
export function validateEffect(e: Effect, name: string) {
  validateAct(e, name)
  const foe =
    e.damage !== undefined || e.mercy !== undefined || e.pacify || e.fatigue !== undefined || e.freeze
  if (allyEffect(e)) {
    requireStat(
      !foe &&
        (e.heal === undefined || integer(e.heal, 1)) &&
        !!(e.heal || e.dispel || e.status || e.cleanse),
      name,
    )
  } else {
    requireStat(
      !!(e.damage || e.mercy || e.pacify || e.fatigue || e.dispel || e.status) && e.heal === undefined,
      name,
    )
    requireStat(
      !(e.pacify && (e.damage || e.mercy || e.freeze || e.dispel || e.status || e.fatigue)) &&
        (!e.freeze || !!e.damage),
      name,
    )
  }
}
