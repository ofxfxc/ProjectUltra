/** @file 取景用的开局。不运行空回合，不触发招式、AI 或阶段事件。 */
import type { Enemy, BattleStatus } from '../../engine/index.ts'
import { compileActs } from '../project/acts.ts'
import { compileGates } from '../project/phases.ts'
import type { Role } from '../project/members.ts'

/** @brief 取景时只限制显示值，来回切换阶段不抹掉作者之前选过的读数。 */
export function phaseLimits(role: Role, selected: number) {
  const count = role.gates?.length ?? 0
  const stage = Math.min(count, Math.max(0, selected))
  const gate = role.gates?.[stage]
  return { stage, count, floor: gate?.hp ?? 1, cap: gate?.mercy ?? 100, locked: !!gate }
}

/** @brief 按每段的最短回合数更新模板时长，保留常驻效果，依次执行入场时解除和赋予。伤害和治疗由读数单独设定。 */
export function stageEffects(e: Pick<Enemy, 'gates' | 'openingStatuses'>, stage: number) {
  const effects = new Map<string, Readonly<BattleStatus>>(
    (e.openingStatuses ?? []).map((x) => [x.id, x]),
  )
  for (const gate of e.gates?.slice(0, stage) ?? []) {
    for (const [id, status] of effects) {
      if (status.sustain) continue
      const turns = status.turns - (gate.rounds ?? 1)
      if (turns <= 0) effects.delete(id)
      else effects.set(id, { ...status, turns })
    }
    if (gate.dispel) effects.delete(gate.dispel)
    if (gate.status) {
      effects.delete(gate.status.id)
      effects.set(gate.status.id, gate.status)
    }
  }
  return [...effects.values()]
}

/** @brief 用取景的状态表确定临时疲惫或清醒，避免预览开关和实战读数相互矛盾。 */
export function stageAwareness(role: Role, key: string, stage: number) {
  if (!role.actSet?.statuses.some((s) => s.awareness)) return
  return stageEffects({ ...compileActs(key, role), ...compileGates(key, role) }, stage)
    .reverse()
    .find((s) => s.awareness)?.awareness
}
