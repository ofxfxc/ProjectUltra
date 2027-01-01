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
