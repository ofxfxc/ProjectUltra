/** @file 战斗沿用场景信号。选招记录各自独立，共享开关只在剧情战斗胜利时提交。 */
import type { EnemyAgent, Encounter, Plugin } from '../../engine/index.ts'
import { sfx } from '../../player/index.ts'
import { soundKeys, onCue } from '../../chart/index.ts'
import { channels, writes, type Channel, type Write } from './signals.ts'
import { battleFlag } from './flags.ts'
import { wire } from './fixtures.ts'
import { cycleKey, moveKey } from './reactions.ts'
import { actKey } from './acts.ts'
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

export interface StageWrite {
  channel: Channel
  write: Write
  /** @brief 选招的角色或发出帧标记的动画槽位。 */
  source?: string
  move?: string
}
export interface StageRecord extends StageWrite {
  battle: string
  before: boolean
  after: boolean
}

/** @brief 选招和动作标记共用本场开关。每次仅计算一次 toggle，再同步到各自的选招记忆。 */
export function stageSignal(
  battle: Encounter,
  channel: Channel,
  write: Write,
  source?: string,
  move?: string,
) {
  const relay = relays.get(battle)
  const { scope, events } = battle
  if (!relay || scope.disposed) return
  const request: StageWrite = { channel, write, source, move }
  const apply = () => {
    const { channel: c, write: w } = request
    if (!channels.includes(c) || !writes.includes(w)) {
      scope.diagnostics.fault('battle-signal', battle.id, 'user:pier.stage', scope.owner, events.current)
      return
    }
    const before = !!relay.values.get(c)
    const after = w === 'on' || (w === 'toggle' && !before)
    relay.values.set(c, after)
    relay.changed.add(c)
    for (const agent of battle.combat.agents) agent.memory.set(wire(c), after)
    if (!scope.disposed && events.wants('user:pier.staged')) {
      scope.emit(
        'user:pier.staged',
        { channel: c, write: w, source, move, battle: battle.id, before, after } satisfies StageRecord,
        source,
      )
    }
    return after
  }
  return events.wants('user:pier.stage')
    ? scope.request('user:pier.stage', request, apply, source)
    : apply()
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

/** @brief 单人空剧本也可以让标记发声和暂存信号，无须先编辑选招规则。 */
export const usesMarkers = (draft: Draft) =>
  draft.waves.some((w) => w.chart?.cues.some((c) => c.kind === 'mark' && c.enabled))

/** @brief 按编队顺序处理已被采纳的招式。试战、重试与失败不会修改地图。 */
export function battleCircuit(draft: Draft): Plugin {
  const tables = rulebooks(draft)
  const markers = usesMarkers(draft)
  const actions = new Map(
    members(draft).flatMap(({ key, role }) => {
      const sends = role.actSet?.actions.flatMap((a) =>
        a.send ? [[actKey(a.id), a.send] as const] : [],
      )
      return sends?.length ? [[key, new Map(sends)] as const] : []
    }),
  )
  return {
    id: 'pier/circuit',
    api: 1,
    setup(api) {
      const world = api.game.world
      api.forBattles((battle, scope) => {
        if (!hasLineup(draft, battle.id)) return
        const values = new Map(channels.map((c) => [c, world.has(wire(c))]))
        const history = (['done', 'safe', 'quiet'] as const).map(
          (key) => [battleFlag(key), world.has(key)] as const,
        )
        relays.set(battle, { values, changed: new Set() })
        function copy(agent: EnemyAgent) {
          for (const [channel, value] of values) agent.memory.set(wire(channel), value)
          for (const [key, value] of history) agent.memory.set(key, value)
        }
        battle.combat.agents.forEach(copy)
        // 只有真实对局接收标记。拖动时间轴和验算回放可读取同一事件，不能发声音或提交剧情。
        if (markers && api.game.role !== 'practice')
          onCue(scope, 'after', ({ data: e }) => {
            const mark = e.cue
            if (e.result !== 'applied' || e.arena !== battle.arena || mark.kind !== 'mark') return
            if (mark.sound !== 'none' && soundKeys.includes(mark.sound)) sfx(mark.sound)
            if (!mark.send || e.source === undefined) return
            const owner = battle.combat.agents[e.source]
            if (owner)
              stageSignal(
                battle,
                mark.send.channel,
                mark.send.write,
                owner.id,
                'chart/' + e.wave + '/' + mark.id,
              )
          })
        // 结果按实际结算顺序只发布一次。菜单预览、无效计划、撤销、演出快进都不发送。
        if (actions.size)
          scope.on('action:result', ({ data }) => {
            if (data.battle !== battle) return
            const {
              act,
              blocked,
              plan: { command },
            } = data.result
            if (!act || blocked || command.kind !== 'act') return
            const owner = battle.combat.agents[command.target]
            const send = owner && actions.get(owner.id)?.get(act)
            if (send) stageSignal(battle, send.channel, send.write, owner.id, act)
          })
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
            if (send) stageSignal(battle, send.channel, send.write, owner.id, move)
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
