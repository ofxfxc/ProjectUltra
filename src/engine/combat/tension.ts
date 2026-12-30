/** @file 防御、道具以及准确度奖励的 TP 记账。预测与结算都按逐条封顶处理。 */
import { batchOf, orderedPlans } from './sequence.ts'
import type { BattleDraft } from './roster.ts'
import type { ActionResult, Plan } from './model.ts'

/** @brief 防御或固定补给立刻可用。复活道具可能因先前的治疗失效，成功复活后才计算收益。 */
export function immediate(r: BattleDraft, p: Plan) {
  if (r.rules.immediateTP === false) return false
  const c = p.command
  return c.kind === 'defend' || (c.kind === 'item' && !r.bag[c.index].reviveOnly)
}

/** @internal 本轮固定即时收入。 */
function deposit(r: BattleDraft, plan: Plan) {
  if (!immediate(r, plan)) return 0
  const c = plan.command
  return (c.kind === 'item' ? r.bag[c.index].tp : r.rules.defendTP) ?? 0
}

/**
 * @brief 求当前计划和任意逐步撤销后的最低起始余额。
 * @details 每批保留累计净开销和批内峰值。逐次加入订单并扫描最多八批，避免对每个前缀重排。
 * 对已经确认可行的计划，降低起始余额后，若某一步仍触及 100，上限后的余额和原计划相同。
 * 因此只需保护触顶前的最大累计净开销。
 */
export function protectedTP(r: BattleDraft, plans: readonly Plan[]) {
  if (!plans.length) return 0
  const rank = batchOf(r)
  const spent = Array<number>(1 + (r.rules.defer?.length ?? 0)).fill(0)
  const peak = [...spent]
  let floor = 0
  for (const plan of plans) {
    const k = rank(plan)
    spent[k] += plan.cost
    peak[k] = Math.max(peak[k], spent[k])
    spent[k] -= deposit(r, plan)
    let total = 0
    for (let j = 0; j < spent.length; j++) {
      floor = Math.max(floor, total + peak[j])
      total += spent[j]
    }
  }
  return floor
}

/** @brief 不执行脚本，仅累积固定收益。撤销时重新计算，不为超过 100 的部分退款。 */
export function budget(r: BattleDraft, plans: readonly Plan[]) {
  let points = r.points
  for (const plan of orderedPlans(r, plans)) {
    points -= plan.cost
    if (points < 0) return points
    points = Math.min(100, points + deposit(r, plan))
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
