/** @file 指令分批。输入、协作和撤销仍用选择次序，结算和 TP 预测共用这里的稳定顺序。 */
import type { BattleRules, Plan } from './model.ts'
import type { BattleDraft } from './roster.ts'
import { requireStat } from './rules.ts'

const valid = new Set(['attack', 'act', 'magic', 'item', 'spare', 'defend', 'pacify'])

/** @brief 复制并检查阶段。一个动作不能属于两批，安抚只有被单独点名时才从魔法中分出。 */
export function readSequence(value: BattleRules['defer']) {
  requireStat(Array.isArray(value) && value.length <= valid.size, 'defer')
  const used = new Set<string>()
  return Array.from(value!, (group, i) => {
    requireStat(Array.isArray(group) && group.length > 0 && group.length <= valid.size, 'defer.' + i)
    for (const name of group) {
      requireStat(valid.has(name) && !used.has(name), 'defer.' + i)
      used.add(name)
    }
    return Object.freeze([...group])
  })
}

/** @brief 根据本场规则推导实际顺序，不执行动作回调或修改输入队列。 */
export function orderedPlans(draft: BattleDraft, plans: readonly Plan[]) {
  const stages = draft.rules.defer
  if (!stages?.length || plans.length < 2) return plans
  const distinct = stages.some((group) => group.includes('pacify'))
  function rank({ actor, command: c }: Plan) {
    const kind =
      distinct && c.kind === 'magic' && draft.heroes[actor].skills[c.index].effect.pacify
        ? 'pacify'
        : c.kind
    return stages!.findIndex((group) => group.includes(kind))
  }
  return [...plans].sort((a, b) => rank(a) - rank(b))
}
