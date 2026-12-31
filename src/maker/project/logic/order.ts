/** @file 房间动作有自己的可拦截阶段。插件拿到的只是本次动作的独立副本，改写不污染后续存档。 */
import { worldCamera, type GameScope, type Game, type TriggerEdge } from '../../../engine/index.ts'
import { sfx } from '../../../player/index.ts'
import { send, wire } from '../signals.ts'
import { react } from './acting.ts'
import { supplyAction } from './stock.ts'
import { moveActor } from './motion.ts'
import type { Course } from '../movement.ts'
import { readOrder } from './read.ts'
import type { Order } from './model.ts'

export type Activation = 'accepted' | 'miss' | 'spent' | 'denied'
export type OrderResult = 'applied' | 'blocked' | 'cancelled' | 'fault'
export interface FiredRule {
  room: string
  rule: string
  edge: TriggerEdge
  result: Activation
}
export interface RoomAction {
  room: string
  rule: string
  index: number
  action: Order
}
export interface ActionReport extends RoomAction {
  result: OrderResult
}

export function activated(scope: GameScope, room: string, edge: TriggerEdge, result: Activation) {
  if (!scope.disposed && scope.events.wants('user:pier.rule'))
    scope.emit('user:pier.rule', { room, rule: edge.id, edge, result } satisfies FiredRule, edge.id)
}

function perform(a: Order, game: Game, paths: readonly Course[]): boolean {
  const w = game.world
  switch (a.type) {
    case 'exchange':
    case 'transfer':
    case 'equip':
    case 'unequip':
      return supplyAction(game, a)
    case 'gesture':
      return react(w, a)
    case 'course':
    case 'go':
    case 'follow':
    case 'steer':
      return moveActor(w, a, paths)
    case 'hold':
      return w.orderFollower((a.ally ?? 1) - 1, {
        mode: 'stay',
        facing: a.dir === 'keep' ? undefined : a.dir,
      })
    case 'depart':
      return w.orderFollower((a.ally ?? 1) - 1, {
        mode: 'go',
        target: { x: a.x, y: a.y },
        speed: a.speed,
        facing: a.dir === 'keep' ? undefined : a.dir,
      })
    case 'recall':
      return w.orderFollower((a.ally ?? 1) - 1, { mode: 'return', speed: a.speed })
    case 'wire': {
      const expected = a.write === 'toggle' ? !w.has(wire(a.channel)) : a.write === 'on'
      return send(w, a.channel, a.write) === expected
    }
    case 'broadcast':
      w.events.emit('user:pier.message', a.name, a.actor)
      return true
    case 'call':
      return w.interact(a.actor)
    case 'focus':
      return worldCamera(w)?.director.select(a.shot, a.snap) ?? false
    case 'sound':
      sfx(a.sound)
      return true
  }
}

/** @brief 队列已取走该项，取消只消耗这一项。相位决定何时入队，拦截器只能改变这次的内容。 */
export function dispatch(
  scope: GameScope,
  game: Game,
  rule: string,
  index: number,
  source: Order,
  paths: readonly Course[] = [],
) {
  const world = game.world
  const room = world.room.id
  let action = source
  const report = (result: OrderResult) => {
    if (!scope.disposed && scope.events.wants('user:pier.ordered'))
      scope.emit(
        'user:pier.ordered',
        { room, rule, index, action: structuredClone(action), result } satisfies ActionReport,
        rule,
      )
    const name = result === 'applied' ? action.onDone : action.onFail
    if (name && !scope.disposed && world.room.id === room)
      scope.emit('user:pier.message', name, 'actor' in action ? action.actor : '$hero')
  }
  function run() {
    if (scope.disposed || game.world !== world || world.room.id !== room) return false
    report(perform(action, game, paths) ? 'applied' : 'blocked')
    return true
  }
  try {
    if (!scope.events.wants('user:pier.order')) {
      run()
      return
    }
    const request: RoomAction = { room, rule, index, action: structuredClone(source) }
    const ran = scope.request(
      'user:pier.order',
      request,
      () => {
        action = readOrder(request.action, 'user:pier.order.action')
        if (action.phase !== source.phase) throw new RangeError('user:pier.order.action.phase')
        return run()
      },
      rule,
    )
    if (!ran) report('cancelled')
  } catch (error) {
    scope.diagnostics.fault('room-action', rule + '/' + index, error, scope.owner, scope.events.current)
    report('fault')
  }
}
