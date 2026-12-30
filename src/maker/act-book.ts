/** @file 编辑敌人行动。删除前扫描全角色库的引用，包括其他场次里未上场的角色。 */
import {
  maxActions,
  maxStatuses,
  usedStatus,
  type ActSpec,
  type StatusSpec,
  type ActSet,
} from './project/act-set.ts'
import { gateUsing } from './project/phases.ts'
import { members, findRole } from './project/members.ts'
import type { Draft } from './project/draft.ts'

export type ActList = keyof ActSet

/** @brief 引用者给出角色和规则的稳定编号。list 省略时检查整张表能否安全恢复默认值。 */
export function ruleUsing(d: Draft, who: string, list?: ActList, id?: number) {
  for (const { key, role } of members(d)) {
    for (const rule of role.tactics?.rules ?? []) {
      const hit = rule.tests.find(
        (t) =>
          t.ref !== undefined &&
          (t.who ?? key) === who &&
          (!list || ((list === 'statuses' ? 'status' : 'performed') === t.fact && t.ref === id)),
      )
      if (hit) return { key, rule: rule.id }
    }
  }
}

/** @brief 新编号与排列位置无关。副本的文本、条件和后续编辑互不影响。 */
export function insertActRow(set: ActSet, list: ActList, copy?: number) {
  const rows: (ActSpec | StatusSpec)[] = set[list]
  if (rows.length >= (list === 'actions' ? maxActions : maxStatuses)) return
  let id = 1
  while (rows.some((x) => x.id === id)) id++
  const template = rows.find((x) => x.id === copy)
  if (copy !== undefined && !template) return
  if (template) rows.splice(rows.indexOf(template) + 1, 0, { ...structuredClone(template), id })
  else if (list === 'actions')
    set.actions.push({
      id,
      name: { 'zh-CN': '行动 ' + id, en: 'ACT ' + id, ja: 'こうどう ' + id },
      mercy: 0,
      cost: 0,
    })
  else
    set.statuses.push({
      id,
      name: { 'zh-CN': '状态 ' + id, en: 'Status ' + id, ja: '状態 ' + id },
      turns: 0,
    })
  return id
}

/** @brief 只移动所在行，状态条件与其他对手的决策引用不需要重排。 */
export function shiftActRow(set: ActSet, list: ActList, id: number, step: -1 | 1) {
  const rows: (ActSpec | StatusSpec)[] = set[list],
    from = rows.findIndex((x) => x.id === id)
  const to = from + step
  if (from < 0 || to < 0 || to >= rows.length) return false
  ;[rows[from], rows[to]] = [rows[to], rows[from]]
  return true
}

export function deleteActRow(d: Draft, who: string, list: ActList, id: number) {
  const role = findRole(d, who)
  if (!role || (list === 'statuses' && gateUsing(role, id) >= 0)) return false
  const set = role.actSet
  if (!set || ruleUsing(d, who, list, id)) return false
  if (list === 'statuses' ? usedStatus(set, id) >= 0 : set.actions.length < 2) return false
  const rows: (ActSpec | StatusSpec)[] = set[list]
  const i = rows.findIndex((x) => x.id === id)
  if (i < 0) return false
  rows.splice(i, 1)
  return true
}
