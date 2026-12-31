/** @file 编队的音乐和布景共用的条件。角色和回合由当前遭遇决定，不允许把行动局部的引用移到其他规则上。 */
import type { Encounter } from '../../engine/index.ts'
import { combine, maxTests, readCheck, type Check } from './tactics.ts'
import { valid, pick } from './schema.ts'
import { matches } from './reactions.ts'
export interface Conditions {
  mode: (typeof combine)[number]
  tests: Check[]
}
export function readConditions(
  config: Record<string, unknown>,
  prefix: string,
  cast?: ReadonlySet<string>,
): Conditions {
  valid(Array.isArray(config.tests) && config.tests.length <= (cast ? maxTests : 0), prefix + '.tests')
  return {
    mode: pick(combine, config.mode, prefix + '.mode'),
    tests: Array.from(config.tests, (raw, i) => {
      const name = prefix + '.tests.' + i,
        test = readCheck(raw, name, cast)
      valid(test.ref === undefined, name + '.ref')
      return test
    }),
  }
}
export function fits(set: Conditions, battle?: Encounter) {
  if (!set.tests.length) return true
  if (!battle) return false
  return matches(set, {
    combat: battle.combat,
    agent: battle.combat.agents[0],
    round: battle.round,
    previous: battle.lastWave,
  })
}
