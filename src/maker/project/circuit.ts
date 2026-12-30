/** @file 战斗沿用场景信号。临时开关保存在本次对手的记忆中，胜利返回地图后才写入进度。 */
import type { EnemyAgent, Plugin } from '../../engine/index.ts'
import { channels, type Channel } from './pieces.ts'
import { wire } from './fixtures.ts'
import { cycleKey, moveKey } from './reactions.ts'
import type { Rule } from './tactics.ts'

const changed = (key: Channel) => 'pier.changed.' + key
const lastTurn = 'pier.staged'
const lastKey = 'pier.played'

/** @brief 仅接受上一轮编队后实际生效的菜单变化。 */
export function activeMove(agent: EnemyAgent | undefined, round: number) {
  if (!agent || agent.memory.get(lastTurn) !== round - 1) return
  const key = agent.memory.get(lastKey)
  return typeof key === 'string' ? key : undefined
}

/** @brief 一幕剧场每条规则绑定当前对手。拆成多层的同一行动只发一次信号。 */
export function battleCircuit(rules: readonly Rule[]): Plugin {
  const table = new Map(rules.map((r) => [moveKey(r.id), r]))
  return {
    id: 'pier/circuit',
    api: 1,
    setup(api) {
      const world = api.game.world
      api.forBattles((battle, scope) => {
        if (battle.id !== 'dusk') return
        const owner = battle.combat.agents[0]
        if (!owner) return
        const local = owner.memory
        for (const c of channels) local.set(wire(c), world.has(wire(c)))
        scope.on('team:ready', ({ data }) => {
          if (data.battle !== battle || local.get(lastTurn) === data.round) return
          local.set(lastTurn, data.round)
          local.delete(lastKey)
          const move = data.accepted.find(
            (i) => i.source === owner.index && i.move && (table.has(i.move) || i.move === cycleKey),
          )?.move
          if (!move) return
          local.set(lastKey, move)
          const send = table.get(move)?.send
          if (!send) return
          const key = wire(send.channel)
          local.set(key, send.write === 'on' || (send.write === 'toggle' && local.get(key) !== true))
          local.set(changed(send.channel), true)
        })
      })

      api.on('battle:closed', ({ data: { game, battle, result } }) => {
        if (game !== api.game || battle.id !== 'dusk' || !battle.story || result !== 'won') return
        const local = battle.combat.agents[0]?.memory
        if (!local) return
        for (const c of channels) {
          if (local.get(changed(c)) !== true) continue
          const key = wire(c),
            value = local.get(key) === true
          if (world.has(key) !== value) world.record(value ? { set: key } : { clear: key })
        }
      })
    },
  }
}
