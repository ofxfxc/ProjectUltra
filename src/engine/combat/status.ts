import type { BattleStatus, HeroState, EnemyState, BattleChange, Effect, Item } from './model.ts'
import type { BattleDraft } from './roster.ts'
import { canSupport, present, validateStatus } from './rules.ts'

type Fighter = HeroState | EnemyState
type Changes = BattleChange[]

/** @brief 汇总所有状态的同名属性，不写入角色基础值。 */
export function modifier(unit: Fighter, key: 'attack' | 'defense' | 'shield' | 'regen') {
  return unit.statuses.reduce((sum, s) => sum + (s[key] ?? 0), 0)
}

/** @brief 同名刷新，不同名并存。用新列表替换以保留上一帧状态。 */
export function addStatus(unit: Fighter, status: Readonly<BattleStatus>) {
  validateStatus(status)
  unit.statuses = [...unit.statuses.filter((s) => s.id !== status.id), { ...status }]
}

/** @brief 返回当前拦住这种退场方式的第一项状态。可在菜单、脚本、选招与实际结算中使用同一次判定。 */
export function departureSeal(
  unit: { readonly statuses?: readonly Readonly<BattleStatus>[] },
  way: 'spare' | 'pacify',
) {
  return unit.statuses?.find((status) => status.seal === way || status.seal === 'peace')
}

/** @brief 只移除编号完全相同的一项。不存在时保留旧数组。 */
export function removeStatus(unit: Fighter, id?: string) {
  if (!id || !unit.statuses.some((s) => s.id === id)) return false
  unit.statuses = unit.statuses.filter((s) => s.id !== id)
  return true
}

/** @brief 按施加顺序消耗护盾，返回穿透后的伤害。 */
export function absorb(unit: Fighter, damage: number) {
  if (!damage || !unit.statuses.some((s) => s.shield)) return damage
  unit.statuses = unit.statuses
    .map((s) => {
      if (!s.shield || !damage) return s
      const used = Math.min(s.shield, damage)
      damage -= used
      return { ...s, shield: s.shield - used }
    })
    .filter(
      (s) => s.shield !== 0 || s.attack || s.defense || s.regen || s.seal || s.pause || s.awareness,
    )
  return damage
}

export function healHero(h: HeroState, hp: number) {
  const gain = Math.min(h.maxHp - h.hp, hp)
  h.hp += gain
  if (h.hp) h.down = 0
  return gain
}

export function hurtHero(h: HeroState, amount: number, turns = 0) {
  const dealt = Math.min(h.hp, amount)
  h.hp -= dealt
  if (!h.hp && dealt) {
    h.down = turns
    h.statuses = []
  }
  return dealt
}

/** @brief 支援型技能统一在目标结算时复查，避免重复消耗。 */
export function support(
  h: HeroState,
  index: number,
  effect: Effect & Pick<Item, 'reviveOnly'>,
  events: Changes,
) {
  if (!canSupport(h, effect)) return false
  if (effect.heal) {
    const down = !h.hp
    const amount = healHero(h, effect.heal)
    if (amount) events.push({ side: 'party', target: index, kind: down ? 'rise' : 'heal', amount })
  }
  const removed = removeStatus(h, effect.dispel)
  if (effect.cleanse) h.statuses = h.statuses.filter((s) => !s.harmful)
  if (effect.status) addStatus(h, effect.status)
  if (removed || effect.status || effect.cleanse)
    events.push({ side: 'party', target: index, kind: 'status', amount: 0 })
  return true
}

/** @brief 入场与每回合使用同一套疲惫判据。 */
export function canTire(e: EnemyState) {
  const threshold = e.tiredAt ?? 0.5
  return (
    !e.gates?.[e.stage] &&
    ((threshold !== false && e.hp <= e.maxHp * threshold) || e.fatigue >= (e.fatigueLimit ?? 100))
  )
}

/** @brief 重新计算临时覆盖。仅影响此时的疲惫资格，不重置累计值。 */
export function refreshTired(e: EnemyState) {
  // 首次覆盖前记住当前值，避免无关状态或扩展设置的疲惫被后来的状态刷新抹去。
  const natural = e.exhausted ?? e.tired
  let tired = natural,
    overridden = false
  for (const s of e.statuses)
    if (s.awareness) {
      overridden = true
      tired = s.awareness === 'tired'
    }
  if (overridden || natural) e.exhausted = natural
  else if (e.exhausted !== undefined) delete e.exhausted
  e.tired = !e.gates?.[e.stage] && tired
}

/** @brief 生命门槛和疲劳均可触发安眠条件。一次结算只报告最终变化。 */
export function checkTired(e: EnemyState, index: number, events: Changes) {
  if (!present(e)) return
  const before = e.tired
  if (canTire(e)) e.exhausted = true
  refreshTired(e)
  if (e.tired !== before)
    events.push({ side: 'enemy', target: index, kind: e.tired ? 'tired' : 'wake', amount: 0 })
}

function tick(unit: Fighter) {
  const regen = modifier(unit, 'regen')
  unit.statuses = unit.statuses
    .filter((s) => s.sustain || s.turns > 1)
    .map((s) => (s.sustain ? s : { ...s, turns: s.turns - 1 }))
  return regen
}

/** @brief 只在所有持续效果已经结算的时点调用，记录变化后重置阶段局部计数。 */
function advance(e: EnemyState, target: number, changes: Changes) {
  const gate = e.gates![e.stage]
  const byHp = e.hp <= gate.hp
  const byMercy = e.mercy >= gate.mercy
  const byTimeout = gate.timeout !== undefined && e.stageTurns >= gate.timeout
  if (!byHp && !byMercy && !byTimeout) return
  e.crossing = Object.freeze({
    previous: e.stage,
    phase: e.stage + 1,
    turns: e.stageTurns,
    hp: e.hp,
    mercy: e.mercy,
    byHp,
    byMercy,
    byTimeout,
  })
  e.stage++
  e.stageTurns = 0
  changes.push({ side: 'enemy', kind: 'phase', target, amount: e.stage })
  const removed = removeStatus(e, gate.dispel)
  if (gate.status) addStatus(e, gate.status)
  if (removed || gate.status) changes.push({ side: 'enemy', kind: 'status', target, amount: 0 })
}

/** @brief 结算回合结束效果，包括自然复苏和首领的阶段阈值。 */
export function finishTurn(r: BattleDraft) {
  const changes: Changes = []
  r.heroes.forEach((h, i) => {
    h.defending = false
    if (h.reserve) return
    if (!h.hp) {
      if (h.down > 0 && --h.down === 0) {
        const amount = healHero(h, Math.ceil(h.maxHp / 6))
        changes.push({ side: 'party', kind: 'rise', target: i, amount })
      }
      return
    }
    const amount = tick(h)
    if (amount > 0) changes.push({ side: 'party', kind: 'heal', target: i, amount: healHero(h, amount) })
    if (amount < 0)
      changes.push({
        side: 'party',
        kind: 'damage',
        target: i,
        amount: hurtHero(h, -amount, r.rules.downTurns),
      })
  })
  r.foes.forEach((e, i) => {
    if (!present(e)) return
    const gate = e.gates?.[e.stage]
    const regen = tick(e)
    if (regen) {
      const before = e.hp
      e.hp = Math.max(gate?.hp ?? 0, Math.min(e.maxHp, e.hp + regen))
      changes.push({
        side: 'enemy',
        kind: regen > 0 ? 'heal' : 'damage',
        target: i,
        amount: Math.abs(e.hp - before),
      })
      if (!e.hp) {
        e.outcome = 'defeated'
        changes.push({ side: 'enemy', kind: 'defeated', target: i, amount: 0 })
        return
      }
    }
    e.stageTurns++
    if (gate && e.stageTurns >= (gate.rounds ?? 1)) advance(e, i, changes)
    checkTired(e, i, changes)
  })
  return changes
}
