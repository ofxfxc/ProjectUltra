/** @file 结算与试算共享的真实队列。纯数值变更只写入调用方提供的战斗副本。 */
import type { ActionResult, Plan } from './model.ts'
import type { BattleDraft } from './roster.ts'
import { present } from './rules.ts'
import { orderedPlans } from './sequence.ts'
import { immediate, credit } from './tension.ts'
import { recordConditions } from './condition-history.ts'
import { execute } from './execute.ts'

/** @brief 每次只模拟一次输入。延后结算、TP 上限、提前胜利与实际执行完全同序。 */
export function resolveQueue(
  draft: BattleDraft,
  queue: readonly Plan[],
  quality: number | readonly number[],
  {
    before,
    after,
    history,
  }: {
    before?: (p: Plan) => void
    after?: (row: ActionResult) => void
    history?: boolean
  } = {},
) {
  const results: ActionResult[] = []
  for (const plan of orderedPlans(draft, queue)) {
    const timing = typeof quality === 'number' ? quality : (quality[plan.actor] ?? 0)
    before?.(plan)
    const row = history
      ? recordConditions(draft, () => execute(draft, plan, timing))
      : execute(draft, plan, timing)
    results.push(row)
    if (immediate(draft, plan)) credit(draft, row)
    if (!draft.foes.some(present)) break
  }
  // 封顶会重写防御与物品文案。实际战斗使用 after 在事务内翻译，失败仍能追溯到具体队员。
  for (const row of results) {
    before?.(row.plan)
    if (!immediate(draft, row.plan)) credit(draft, row)
    after?.(row)
  }
  return results
}
