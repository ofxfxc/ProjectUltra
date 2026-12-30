/** @file 在相邻门槛之间编辑。插入与删除不改变已有门槛的阈值、时限与状态引用。 */
import type { Role } from './project/members.ts'
import { maxGates } from './project/phases.ts'

/** @brief 第 i 项允许的闭区间。split 时保留当前项，在它之前插入。 */
export function gateRange(role: Role, i: number, split = false) {
  const prev = role.gates?.[i - 1],
    next = role.gates?.[split ? i : i + 1]
  return {
    hp: [(next?.hp ?? 0) + 1, (prev?.hp ?? role.hp) - 1],
    mercy: [(prev?.mercy ?? 0) + 1, (next?.mercy ?? 100) - 1],
  } as const
}

/** @brief 末段的 i 等于已有门槛数。插不下时可选择更宽的相邻区间。 */
export function canInsertGate(role: Role, i: number) {
  const count = role.gates?.length ?? 0
  if (count >= maxGates || !Number.isInteger(i) || i < 0 || i > count) return false
  const { hp, mercy } = gateRange(role, i, true)
  return hp[0] <= hp[1] && mercy[0] <= mercy[1]
}

export function insertGate(role: Role, i: number) {
  if (!canInsertGate(role, i)) return false
  const { hp, mercy } = gateRange(role, i, true)
  ;(role.gates ??= []).splice(i, 0, {
    hp: Math.ceil((hp[0] + hp[1]) / 2),
    mercy: Math.floor((mercy[0] + mercy[1]) / 2),
    rounds: 1,
  })
  return true
}

export function deleteGate(role: Role, i: number) {
  if (!role.gates || !Number.isInteger(i) || i < 0 || i >= role.gates.length) return false
  role.gates.splice(i, 1)
  if (!role.gates.length) delete role.gates
  return true
}
