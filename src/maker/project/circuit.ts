/** @file 战斗沿用场景信号。选招记录各自独立，共享开关只在剧情战斗胜利时提交。 */
import type { EnemyAgent, Encounter, Plugin } from '../../engine/index.ts'
import { channels, type Channel, type Write } from './signals.ts'
import { wire } from './fixtures.ts'
import { cycleKey, moveKey } from './reactions.ts'
import { members } from './members.ts'
import { hasLineup } from './lineups.ts'
import type { Draft } from './draft.ts'

const lastTurn = 'pier.staged'
const lastKey = 'pier.played'
type Relay = { values: Map<Channel, boolean>; changed: Set<Channel> }
const relays = new WeakMap<Encounter, Relay>()

/** @brief 仅接受上一轮编队后实际生效的菜单变化。 */
export function activeMove(agent: EnemyAgent | undefined, round: number) {
  if (!agent || agent.memory.get(lastTurn) !== round - 1) return
  const key = agent.memory.get(lastKey)
  return typeof key === 'string' ? key : undefined
}

/** @brief 选招和动作标记共用本场开关。每次仅计算一次 toggle，再同步到各自的选招记忆。 */
export function stageSignal(battle: Encounter, channel: Channel, write: Write) {
  const relay = relays.get(battle)
  if (!relay) return
  const value = write === 'on' || (write === 'toggle' && !relay.values.get(channel))
  relay.values.set(channel, value)
  relay.changed.add(channel)
  for (const agent of battle.combat.agents) agent.memory.set(wire(channel), value)
  return value
}

/** @brief 规则按角色 ID 分表，避免同名招式串线。一次行动拆成多层攻击也只发送一个信号。 */
export function rulebooks(draft: Draft) {
  return new Map(
    members(draft).map(({ key, role }) => [
      key,
      new Map((role.tactics?.rules ?? []).map((r) => [moveKey(r.id), r])),
    ]),
  )
}

/** @brief 按编队顺序处理已被采纳的招式。试战、重试与失败不会修改地图。 */
export function battleCircuit(draft: Draft): Plugin {
  const tables = rulebooks(draft)
  return {
    id: 'pier/circuit',
    api: 1,
    setup(api) {
      const world = api.game.world
      api.forBattles((battle, scope) => {
        if (!hasLineup(draft, battle.id)) return
        const values = new Map(channels.map((c) => [c, world.has(wire(c))]))
        relays.set(battle, { values, changed: new Set() })
        function copy(agent: EnemyAgent) {
          for (const [channel, value] of values) agent.memory.set(wire(channel), value)
        }
        battle.combat.agents.forEach(copy)
        scope.on('enemy:enter', ({ data }) => {
          if (data.battle === battle) copy(data.agent)
        })
        scope.on('team:ready', ({ data }) => {
          if (data.battle !== battle) return
          for (const owner of battle.combat.agents) {
            const table = tables.get(owner.id)
            const local = owner.memory
            if (!table || local.get(lastTurn) === data.round) continue
            local.set(lastTurn, data.round)
            local.delete(lastKey)
            const move = data.accepted.find(
              (i) => i.source === owner.index && i.move && (table.has(i.move) || i.move === cycleKey),
            )?.move
            if (!move) continue
            local.set(lastKey, move)
            const send = table.get(move)?.send
            if (send) stageSignal(battle, send.channel, send.write)
          }
        })
      })
      // 战斗收尾时只暂存。剧情提交被否决时不能把暂存的开关带回地图。
      let closing: Encounter | undefined
      api.on('battle:result', ({ data: { battle, result } }) => {
        if (battle.story && result === 'won' && relays.has(battle)) closing = battle
      })
      api.on('battle:closed', ({ data: { battle } }) => {
        relays.delete(battle)
        if (closing === battle) closing = undefined
      })
      api.on('script:after', ({ data }) => {
        if (!closing || data.world !== world || !data.verdict || data.event.encounter !== closing.id)
          return
        const relay = relays.get(closing)
        closing = undefined
        if (!relay) return
        for (const c of channels) {
          if (!relay.changed.has(c)) continue
          const key = wire(c),
            value = relay.values.get(c)
          if (world.has(key) !== value) world.record(value ? { set: key } : { clear: key })
        }
      })
    },
  }
}
