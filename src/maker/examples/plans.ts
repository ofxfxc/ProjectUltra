/** @file 把常见战况写成可在规则页再编辑的谓词。编号只对当前角色生效。 */
import { nextRule, type Check, type Rule, type Tactics } from '../project/tactics.ts'
export const is = (fact: Check['fact'], value = 1, who?: string, ref?: number): Check => ({
  fact,
  op: 'eq',
  value,
  who,
  ref,
})
export const act = (id: number): Check => ({ fact: 'performed', op: 'gte', value: 1, ref: id })
export function book(steps: number[]) {
  const page: Tactics = { rules: [], fallback: { order: 'loop', steps } }
  function play(wave: Rule['wave'], tests: Check[], say: Rule['say'], extra: Partial<Rule> = {}) {
    const rule = nextRule(page.rules, 0)
    page.rules.push({
      ...rule,
      priority: Math.max(0, 9 - page.rules.length),
      wave,
      tests,
      say,
      ...extra,
    })
  }
  return { page, play }
}
export function missing(who: string) {
  return [is('defeated', 1, who), is('frozen', 1, who)]
}
export function safe(who: string) {
  return [is('spared', 1, who), is('pacified', 1, who)]
}
