/** @file 各市场在同一份清单中追加各自的材料。没有权限判断或自动批准逻辑。 */
import type { Source } from './sources.ts'
import type { Profile } from './profile.ts'
export const groups = {
  first: '先查权利与发行主体',
  register: '选择登记和保护范围',
  publish: '按地区办理发行',
  store: '提交商店与分级',
  review: '最后核对与更新',
} as const
export type Section = keyof typeof groups
export interface Task {
  id: string
  section: Section
  title: string
  details: string
  record: string
  links: Source[]
}
export type Add = (
  id: string,
  section: Section,
  title: string,
  details: string,
  record: string,
  ...links: Source[]
) => void
/** @brief 同一编号在一份材料内只能出现一次。保留地区模块中的先后关系。 */
export function compose(p: Profile, authors: readonly ((p: Profile, add: Add) => void)[]) {
  const rows: Task[] = []
  const ids = new Set<string>()
  const add: Add = (id, section, title, details, record, ...links) => {
    if (ids.has(id) || !/^[a-z][\w-]+$/.test(id)) throw Error('事项编号冲突 · ' + id)
    ids.add(id)
    rows.push({ id, section, title, details, record, links })
  }
  for (const run of authors) run(p, add)
  return Object.keys(groups).flatMap((s) => rows.filter((row) => row.section === s))
}
