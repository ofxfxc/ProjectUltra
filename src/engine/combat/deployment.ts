/** @file 出入场按批次校验。成员只追加，暂离不会改变原有角色的索引或销毁其记忆。 */
import { EnemyAgent } from './agent.ts'
import { createHero, createEnemy, type Roster } from './roster.ts'
import { integer, requireStat } from './rules.ts'
import type { Hero, Enemy, MemberRef } from './model.ts'
import type { Combat } from '../combat.ts'

/** @brief 调入、暂离、追加新的参战者。新增角色必须有独立的稳定 ID，允许声明为候场。 */
export interface Rotation<T> {
  enter?: readonly MemberRef[]
  withdraw?: readonly MemberRef[]
  add?: readonly T[]
}
/** @brief 一次原子换阵，同时调度敌我双方。参战中的临时队员不写入地图队伍。 */
export interface Deployment {
  party?: Rotation<Hero>
  enemy?: Rotation<Enemy>
}
/** @brief 使用战斗内稳定索引记录实际变化，新增且立即上场的角色同时计入 added 和 entered。 */
export interface RosterDelta {
  entered: readonly number[]
  withdrawn: readonly number[]
  added: readonly number[]
}
/** @brief 换阵成功时两方各自的增量。 */
export interface DeploymentResult {
  party: RosterDelta
  enemy: RosterDelta
}

type Unit = { hp: number; reserve?: boolean; spared?: boolean }
function measure<T extends Unit>(
  members: readonly T[],
  ids: readonly (string | undefined)[],
  changes: Rotation<unknown> = {},
  additions: readonly T[],
  party: boolean,
) {
  const known = new Map<string, number>()
  ids.forEach((id, i) => {
    if (id !== undefined) known.set(id, i)
  })
  const entered: number[] = [],
    withdrawn: number[] = [],
    added: number[] = []
  const touched = new Set<number>(),
    away = new Set<number>()
  members.forEach((u, i) => {
    if (u.reserve) away.add(i)
  })
  for (const [op, list] of [
    ['enter', changes.enter ?? []],
    ['withdraw', changes.withdraw ?? []],
  ] as const) {
    requireStat(Array.isArray(list), '调度名单')
    for (const ref of list) {
      const i = typeof ref === 'number' ? ref : (known.get(ref) ?? -1)
      requireStat(
        integer(i, 0, members.length - 1) && !touched.has(i),
        '未知或重复的角色 ' + String(ref),
      )
      touched.add(i)
      const u = members[i]
      requireStat(party || (!!u.hp && !u.spared), '角色已经离场 ' + String(ref))
      if (op === 'enter' && away.delete(i)) entered.push(i)
      if (op === 'withdraw' && !away.has(i)) {
        away.add(i)
        withdrawn.push(i)
      }
    }
  }
  for (const [offset, u] of additions.entries()) {
    const i = members.length + offset
    const id = (u as T & { id?: string }).id
    requireStat(typeof id === 'string' && !!id && !known.has(id), '增援需要独立的角色 ID')
    known.set(id!, i)
    added.push(i)
    if (!u.reserve) entered.push(i)
  }
  requireStat(
    members.some((u, i) => !away.has(i) && !!u.hp && !u.spared) ||
      additions.some((u) => !u.reserve && !!u.hp),
    party ? '至少一名在场队员有行动能力' : '至少一名敌人仍在场',
  )
  return { entered, withdrawn, added }
}

/** @internal 新状态、招式和 ID 全部通过检查才写入。旧 EnemyAgent 与角色对象始终保留。 */
export function rearrange(
  combat: Combat,
  r: Roster,
  agents: EnemyAgent[],
  changes: Deployment,
): DeploymentResult {
  const { party: team, enemy: formation } = changes
  for (const group of [team, formation]) {
    requireStat(
      group === undefined ||
        (!!group &&
          typeof group === 'object' &&
          !Array.isArray(group) &&
          Array.isArray(group.add ?? [])),
      '调度请求',
    )
  }
  const allies = (team?.add ?? []).map(createHero)
  const foes = (formation?.add ?? []).map(createEnemy)
  for (const h of allies) if (!h.hp) h.down = r.rules.downTurns ?? 0
  const party = measure(
    r.heroes,
    r.heroes.map((h) => h.id),
    team,
    allies,
    true,
  )
  const enemy = measure(
    r.foes,
    agents.map((a) => a.id),
    formation,
    foes,
    false,
  )
  const reinforcements = foes.map((f, i) => new EnemyAgent(combat, agents.length + i, f.id!, f))
  for (const h of allies) r.heroes.push(h)
  for (const f of foes) r.foes.push(f)
  for (const agent of reinforcements) agents.push(agent)
  for (const i of party.withdrawn) {
    r.heroes[i].reserve = true
    r.heroes[i].defending = false
  }
  for (const i of party.entered) r.heroes[i].reserve = false
  for (const i of enemy.withdrawn) r.foes[i].reserve = true
  for (const i of enemy.entered) r.foes[i].reserve = false
  return { party, enemy }
}
