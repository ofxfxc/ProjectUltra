/** @file 对同一产品与发行范围生成稳定、有序、可核验的工作清单。 */
import { compose } from './tasks.ts'
import { basics } from './core.ts'
import { china } from './china.ts'
import { abroad } from './regions.ts'
import { channels } from './channels.ts'
import { profile, readPlan, type Profile } from './profile.ts'

export function list(p: Profile) {
  const rows = compose(profile(p), [basics, china, abroad, channels])
  return [...rows.filter((row) => row.id !== 'handoff'), ...rows.filter((row) => row.id === 'handoff')]
}
export const load = (value: unknown) => readPlan(value, (p) => list(p).map((t) => t.id))

/** @brief 预填页可公开展示选定的范围。拒绝包含内部记录、费用或既有权利结论的模板。 */
export function freshTemplate(value: unknown) {
  const clean = load(value)
  if (Object.keys(clean.entries).length || clean.budget.length || clean.profile.rights !== 'unknown')
    throw Error('请使用权利待核实、未填进度、索引和费用的新计划作为模板')
  return clean
}
