/** @file 把房间事件接入逻辑时钟。干预、物件交互和镜头仍走各自的公开事件。 */
import {
  TriggerSet,
  type TriggerEdge,
  type Plugin,
  type GameScope,
  type Game,
  type World,
  type WorldInput,
} from '../../../engine/index.ts'
import { district, type District, type Atlas } from '../atlas.ts'
import { messages } from './messages.ts'
import { missing, actors } from './references.ts'
import { acting } from './acting.ts'
import { matches, observation, type ObservationFrame } from './facts.ts'
import { activated } from './order.ts'
import { Orders, idle } from './queue.ts'
import type { RoomRule } from './model.ts'

const running = new WeakMap<World, TriggerSet<ObservationFrame>>()
export const ruleSet = (w: World) => running.get(w)
export const played = (room: string, id: string) => 'pier.event.' + room + '.' + id

function attach(game: Game, w: World, scope: GameScope, page: District) {
  const blocked = new WeakSet<WorldInput>()
  const room = w.room.id
  const rules = (page.logic ?? []).filter((r) => {
    if (!r.enabled) return false
    const lost = missing(page, r, game.party.length)
    if (!lost.length) return true
    scope.diagnostics.fault('room-reference', room + '/' + r.id, lost.join(', '), scope.owner)
    return false
  })
  if (!rules.length) return
  acting(w, scope, actors(page, false, game.party.length))
  const recent = messages(game, w, scope, rules)
  const queue = new Orders(rules, page.paths)
  let accepted = new Set<string>()

  // 按完整的一次进入抽签。退出时即使条件反向，也不能让没抽中的动作执行结尾。
  function emit(row: RoomRule, e: TriggerEdge) {
    if (e.phase === 'enter') {
      accepted.delete(row.id)
      const key = played(room, row.id)
      if (row.once && w.has(key)) return activated(scope, room, e, 'spent')
      if (!scope.events.dice.chance(row.chance / 100)) return activated(scope, room, e, 'miss')
      if (row.once) {
        w.record({ set: key })
        if (!w.has(key) || scope.disposed) return activated(scope, room, e, 'denied')
      }
      accepted.add(row.id)
    }
    if (!accepted.has(row.id)) return
    queue.add(row, e)
    if (e.phase === 'leave') accepted.delete(row.id)
    activated(scope, room, e, 'accepted')
  }
  const bank = new TriggerSet<ObservationFrame>(scope, {
    id: 'pier/' + room,
    rules: rules.map((row) => ({
      id: row.id,
      rise: row.rise / 1000,
      fall: row.fall / 1000,
      period: row.period / 1000,
      test: (frame) => matches(row, frame),
      run: (e) => emit(row, e),
    })),
  })
  running.set(w, bank)
  scope.own(() => {
    if (running.get(w) === bank) running.delete(w)
  })
  w.snapshots.bind(
    'pier/events',
    {
      save: () => ({
        version: 1,
        bank: bank.save(),
        accepted: [...accepted].filter((id) => bank.state(id)?.active),
        queue: queue.save(),
      }),
      restore: (raw) => {
        if (
          !raw ||
          typeof raw !== 'object' ||
          Array.isArray(raw) ||
          !('version' in raw) ||
          raw.version !== 1
        )
          return false
        const next = raw.accepted
        if (!Array.isArray(next) || next.length > rules.length || new Set(next).size !== next.length)
          return false
        const before = bank.save()
        if (!bank.restore(raw.bank)) return false
        if (
          next.some((id) => typeof id !== 'string' || !bank.state(id)?.active) ||
          !queue.restore(raw.queue)
        ) {
          bank.restore(before)
          return false
        }
        accepted = new Set(next as string[])
        return true
      },
    },
    scope,
  )
  scope.on(
    'world:input',
    ({ data }) => {
      if (!idle(w)) blocked.add(data)
    },
    { priority: 100 },
  )
  scope.on(
    'world:step',
    ({ data }) => {
      if (blocked.has(data) || !queue.flush(game, scope)) return
      bank.step(observation(game, data, recent?.sample(data.dt)), data.dt)
      queue.flush(game, scope)
    },
    { priority: -100 },
  )
}

/** @brief 只为配置了规则的地图分配触发器。离开后，旧房间余下的动作随作用域释放。 */
export function roomLogic(d: Atlas): Plugin {
  return {
    id: 'pier/events',
    api: 1,
    setup(api) {
      api.forRooms(({ world, room }, scope) => {
        const page = district(d, room.id)
        if (page?.logic?.length) attach(api.game, world, scope, page)
      })
    },
  }
}
