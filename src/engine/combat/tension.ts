/** @file 防御、道具以及准确度奖励的 TP 记账。预测与结算都按逐条封顶处理。 */
import { orderedPlans } from './sequence.ts'
import type { BattleDraft } from './roster.ts'
import type { ActionResult, Plan } from './model.ts'

/** @brief 防御或固定补给立刻可用。复活道具可能因先前的治疗失效，成功复活后才计算收益。 */
export function immediate(r: BattleDraft, p: Plan) {
  if (r.rules.immediateTP === false) return false
  const c = p.command
  return c.kind === 'defend' || (c.kind === 'item' && !r.bag[c.index].reviveOnly)
}

/** @brief 不执行脚本，仅累积固定收益。撤销时重新计算，不为超过 100 的部分退款。 */
export function budget(r: BattleDraft, plans: readonly Plan[]) {
  let points = r.points
  for (const plan of orderedPlans(r, plans)) {
    points -= plan.cost
    if (points < 0) return points
    if (immediate(r, plan)) {
      const c = plan.command
      const n = c.kind === 'item' ? r.bag[c.index].tp : r.rules.defendTP
      points = Math.min(100, points + (n ?? 0))
    }
  }
  return points
}

/** @brief 把实际生效的收入写回战报。未命中的攻击、失效的魔法或道具没有收益。 */
export function credit(r: BattleDraft, row: ActionResult) {
  row.gain = Math.min(row.gain, 100 - r.points)
  r.points += row.gain
  const c = row.plan.command
  if (c.kind === 'defend') {
    row.message = {
      key: 'log.defend',
      values: { hero: r.heroes[row.plan.actor].name, amount: row.gain },
    }
    row.changes[0].amount = row.gain
  } else if (c.kind === 'item' && row.gain) {
    const values = { amount: row.gain, name: r.bag[c.index].name, result: row.message }
    row.message = { key: row.changes.length ? 'log.restoreTP' : 'log.onlyTP', values }
  }
}
