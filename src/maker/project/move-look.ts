/** @file 将临时界面绑定到已生效的招式和角色实例。重复绘制、试算和翻页不会重发事件。 */
import type { Encounter, GameScope, PluginContext } from '../../engine/index.ts'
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
    case 'aim':
    case 'target':
      return row.target.side === 'enemy' && row.target.id === id
    case 'bubble':
      return row.battle.combat.agents[row.line.source]?.id === id
    default:
      return true
  }
}

export function moveLooks(
  plugin: PluginContext,
  stack: BattleLookStack,
  draft: Draft,
  preview?: LookPreview,
) {
  const tables = rulebooks(draft)
  function install(
    battle: Encounter,
    parent: GameScope,
    source: number,
    move: string,
    round: number,
    trial = false,
  ) {
    if (!hasLineup(draft, battle.id)) return
    const life = battle.enemies[source]
    if (!life?.agent.active || life.scope.disposed) return
    const actor = life.agent.id
    const rule = tables.get(actor)?.get(move)
    if (!rule?.look) return
    const details: MoveLook = { battle, actor, move, round, look: readBattleLook(rule.look) }
    const stamp = { battle, actor, move, round }
    const apply = () => {
      if (parent.disposed || life.scope.disposed) return
      let look: BattleLook
      try {
        look = readBattleLook(details.look)
      } catch (error) {
        parent.diagnostics.fault(
          'move-look',
          actor + '/' + move,
          error,
          parent.owner,
          parent.events.current,
        )
        return 'fault' as const
      }
      if (!Object.keys(look).length || parent.disposed || life.scope.disposed) return
      const duration = parent
      // 平级时先出场者优先。每个字段独立继承，未改动的颜色与布局仍由其他层决定。
      const remove = stack.add(duration, look, {
        priority: 2 + (maxOnstage + 1) * rule.priority + maxOnstage - source,
        when: (row) => row.battle === battle && belongs(actor, row),
      })
      if (trial) return
      duration.own(() => {
        remove()
        if (!battle.scope.disposed && plugin.events.wants('user:pier.lookEnded'))
          battle.scope.emit('user:pier.lookEnded', stamp, actor)
      })
      if (duration.events.wants('user:pier.lookApplied'))
        duration.emit('user:pier.lookApplied', { ...stamp, look }, actor)
      return true
    }
    if (!trial && parent.events.wants('user:pier.look')) {
      const done = parent.request('user:pier.look', details, apply, actor)
      if (done !== true && !battle.scope.disposed && parent.events.wants('user:pier.lookBlocked'))
        battle.scope.emit(
          'user:pier.lookBlocked',
          { ...stamp, reason: done === 'fault' ? 'fault' : 'blocked' },
          actor,
        )
    } else apply()
  }
  if (preview) {
    plugin.forBattles((battle, scope) =>
      install(
        battle,
        scope,
        battle.combat.agents.findIndex((a) => a.id === preview.actor),
        moveKey(preview.rule),
        battle.round,
        true,
      ),
    )
    return
  }
  plugin.forMoves(({ intents, agent, battle, scope, round }) => {
    const table = tables.get(agent.id)
    const move = intents.find((i) => i.move && table?.has(i.move))?.move
    if (move) install(battle, scope, agent.index, move, round)
  })
}
