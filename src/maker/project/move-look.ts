/** @file 将临时界面绑定到已生效的招式和角色实例。重复绘制、试算和翻页不会重发事件。 */
import type { Encounter, GameScope } from '../../engine/index.ts'
import {
  BattleLookStack,
  readBattleLook,
  type BattleLook,
  type LookContext,
} from '../../player/index.ts'
import { rulebooks } from './circuit.ts'
import { moveKey } from './reactions.ts'
import type { Draft } from './draft.ts'
import { hasLineup, maxOnstage } from './lineups.ts'

export type LookPreview = { actor: string; rule: number }
export interface MoveLook {
  battle: Encounter
  actor: string
  move: string
  round: number
  look: BattleLook
}

/** @brief 发言人、目标行与行动列表按角色身份匹配。场地共用的 TP 和判定方向由参与者共同影响。 */
export function belongs(id: string, row: Readonly<LookContext>) {
  switch (row.part) {
    case 'list':
      return row.owner === id
    case 'target':
      return row.target.side === 'enemy' && row.target.id === id
    case 'bubble':
      return row.battle.combat.agents[row.line.source]?.id === id
    default:
      return true
  }
}

export function moveLooks(stack: BattleLookStack, draft: Draft, preview?: LookPreview) {
  const tables = rulebooks(draft)
  return (battle: Encounter, scope: GameScope) => {
    if (!hasLineup(draft, battle.id)) return
    const install = (parent: GameScope, source: number, move: string, round: number, trial = false) => {
      const life = battle.enemies[source]
      if (!life?.agent.active || life.scope.disposed) return
      const actor = life.agent.id
      const rule = tables.get(actor)?.get(move)
      if (!rule?.look) return
      const details: MoveLook = { battle, actor, move, round, look: readBattleLook(rule.look) }
      const apply = () => {
        if (parent.disposed || life.scope.disposed) return
        const look = readBattleLook(details.look)
        const duration = parent.fork(life.scope)
        const stamp = { battle, actor, move, round }
        // 平级时先出场者优先。每个字段独立继承，未改动的颜色与布局仍由其他层决定。
        stack.add(duration, look, {
          priority: 2 + (maxOnstage + 1) * rule.priority + maxOnstage - source,
          when: (row) => row.battle === battle && belongs(actor, row),
        })
        if (trial) return
        duration.own(() => {
          if (!scope.disposed && scope.events.wants('user:pier.lookEnded'))
            scope.emit('user:pier.lookEnded', stamp, actor)
        })
        if (duration.events.wants('user:pier.lookApplied'))
          duration.emit('user:pier.lookApplied', { ...stamp, look }, actor)
      }
      if (!trial && parent.events.wants('user:pier.look'))
        parent.request('user:pier.look', details, apply, actor)
      else apply()
    }
    if (preview) {
      install(
        scope,
        battle.combat.agents.findIndex((a) => a.id === preview.actor),
        moveKey(preview.rule),
        battle.round,
        true,
      )
      return
    }
    let active: GameScope | undefined
    scope.on('team:ready', ({ data }) => {
      if (data.battle !== battle) return
      active?.dispose()
      const turn = (active = scope.fork())
      for (const a of battle.combat.agents) {
        const table = tables.get(a.id)
        const move = data.accepted.find(
          (i) => i.source === a.index && i.move && table?.has(i.move),
        )?.move
        if (!move) continue
        try {
          install(turn, a.index, move, data.round)
        } catch (error) {
          scope.diagnostics.fault('look', a.id + '/' + move, error, scope.owner, scope.events.current)
        }
      }
    })
  }
}
