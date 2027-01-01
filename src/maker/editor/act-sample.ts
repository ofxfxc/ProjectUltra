/** @file 行动表的实时画面。预览始终创建短命战斗，既不修改角色设置，也不沿用上一轮输入。 */
import type { Encounter } from '../../engine/index.ts'
import { battleFlag } from '../project/flags.ts'
import { performer } from '../project/act-set.ts'
import { makeStatus } from '../project/acts.ts'
import { findRole } from '../project/members.ts'
import { lineupFor } from '../project/lineups.ts'
import type { Draft } from '../project/draft.ts'
import type { ActList } from '../act-book.ts'

export type ActFocus = { list: ActList; id: number; meet: boolean }

/** @brief 编辑未出场的角色时只为预览临时单人出场，继承这场的开局与配色。 */
export function castSample(d: Draft, battle: string, who: string) {
  const group = lineupFor(d, battle)
  if (!group || group.actors.includes(who) || !findRole(d, who)) return d
  return { ...d, lineups: d.lineups!.map((g) => (g.id === battle ? { ...g, actors: [who] } : g)) }
}

/** @brief 通过正常选令进入行动列表。可以临时满足前置条件，但保留真实费用、开场 TP 和灰色文字。 */
export function showAct(b: Encounter, d: Draft, who: string, focus: ActFocus) {
  const target = b.combat.agents.findIndex((a) => a.id === who)
  const set = findRole(d, who)?.actSet
  if (target < 0 || !set) return
  const status = (id: number) => {
    const data = set.statuses.find((s) => s.id === id)
    return data && makeStatus(who, data)
  }
  if (focus.list === 'statuses') {
    const effect = status(focus.id)
    if (effect) b.combat.affect('enemy', target, effect)
    b.choose(b.options.findIndex((o) => o.id === 0))
    b.focus(b.options.findIndex((o) => o.side === 'enemy' && o.id === target))
    return
  }
  const index = set.actions.findIndex((a) => a.id === focus.id)
  const choice = set.actions[index]
  if (!choice) return
  const required = performer(choice)
  if (required !== undefined) {
    if (!b.combat.living.includes(required)) return
    for (const i of b.combat.living) {
      if (i === required) break
      if (!b.submit({ kind: 'defend', target: 0 })) return
    }
  }
  if (focus.meet && choice.tests) {
    const probes = choice.any ? choice.tests.slice(0, 1) : choice.tests
    for (const test of probes) b.combat.agents[target].memory.set(battleFlag(test.key), !test.off)
  }
  if (focus.meet && choice.requires) {
    const effect = status(choice.requires.status)
    if (effect) {
      if (choice.requires.absent) b.combat.dispel('enemy', target, effect.id)
      else b.combat.affect('enemy', target, effect)
    }
  }
  b.choose(b.options.findIndex((o) => o.id === 1))
  b.choose(b.options.findIndex((o) => o.side === 'enemy' && o.id === target))
  if (b.stage === 'detail') b.focus(b.options.findIndex((o) => o.id === index))
}
