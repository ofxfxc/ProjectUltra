/** @file 在选令和真正执行时共用同一组条件。检查不消耗预算，不调用 perform。 */
import { synchronous } from '../events/diagnostics.ts'
import type { Act } from './model.ts'
import type { BattleDraft } from './roster.ts'

const evaluating = new WeakSet<Act>()

/** @brief 只传查询口，不泄露代理、随机源或记忆写入操作。 */
export function memoryReader(r: BattleDraft, target: number) {
  const read = r.readEnemy
  return (key: string, enemy = target) => read?.(enemy, key)
}

/** @brief 预览时传实时阵容，执行时传事务内阵容，前一条命令引起的变更立即可见。 */
export function checkAct(r: BattleDraft, actor: number, target: number, act: Act): boolean {
  if (!act.when) return true
  if (evaluating.has(act)) throw new TypeError('行动条件递归查询自身：' + act.name)
  evaluating.add(act)
  try {
    const result = act.when(r.heroes[actor], r.foes[target], {
      readMemory: memoryReader(r, target),
      actor,
      target,
      round: r.round,
      party: r.heroes,
      enemies: r.foes,
    })
    synchronous(result)
    if (typeof result !== 'boolean') throw new TypeError('行动条件须返回布尔值：' + act.name)
    return result
  } finally {
    evaluating.delete(act)
  }
}
