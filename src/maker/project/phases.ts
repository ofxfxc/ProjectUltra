/** @file 每个角色独立的阶段表。位置决定顺序，状态仍引用角色本地编号。 */
import type { PhaseGate } from '../../engine/index.ts'
import type { Role } from './members.ts'
import type { ActSet } from './act-set.ts'
import { object, integer, valid } from './schema.ts'
import { makeStatus } from './acts.ts'

export const maxGates = 8
export const maxPhaseTurns = 99

/** @brief HP 为在本阶段能压到的最低生命，饶恕为可达到的最高百分比。 */
export interface Gate {
  hp: number
  mercy: number
  rounds: number
  timeout?: number
  dispel?: number
  apply?: number
}

export function gateUsing(role: Role, id?: number) {
  return (
    role.gates?.findIndex((g) =>
      id === undefined
        ? g.apply !== undefined || g.dispel !== undefined
        : g.apply === id || g.dispel === id,
    ) ?? -1
  )
}

/** @brief 导入时严格检查次序，不替作者改变分支、时限或状态。 */
export function readGates(input: unknown, key: string, hp: number, set?: ActSet): Gate[] {
  const path = key + '.gates'
  valid(Array.isArray(input) && input.length > 0 && input.length <= maxGates, path)
  let lastHp = hp,
    lastMercy = 0
  return Array.from(input, (v, i) => {
    const p = path + '.' + i + '.',
      src = object(v, path + '.' + i)
    const rounds = integer(src.rounds, [1, maxPhaseTurns], p + 'rounds')
    function status(field: 'dispel' | 'apply') {
      const ref = src[field]
      if (ref === undefined) return {}
      valid(typeof ref === 'number' && set?.statuses.some((s) => s.id === ref), p + field)
      return { [field]: ref }
    }
    const gate: Gate = {
      hp: integer(src.hp, [1, lastHp - 1], p + 'hp'),
      mercy: integer(src.mercy, [lastMercy + 1, 99], p + 'mercy'),
      rounds,
      ...(src.timeout !== undefined && {
        timeout: integer(src.timeout, [rounds, maxPhaseTurns], p + 'timeout'),
      }),
      ...status('apply'),
      ...status('dispel'),
    }
    lastHp = gate.hp
    lastMercy = gate.mercy
    return gate
  })
}

/** @brief 转为标准阶段门槛，解析同一角色的状态，不保留编辑对象引用。 */
export function compileGates(key: string, role: Role): { gates?: PhaseGate[] } {
  const status = (id: number) => {
    const source = role.actSet?.statuses.find((s) => s.id === id)
    if (!source) throw new RangeError(key + '.status.' + id)
    return makeStatus(key, source)
  }
  if (!role.gates) return {}
  return {
    gates: role.gates.map(({ apply, dispel, ...gate }) => ({
      ...gate,
      ...(apply !== undefined && { status: status(apply) }),
      ...(dispel !== undefined && { dispel: status(dispel).id }),
    })),
  }
}
