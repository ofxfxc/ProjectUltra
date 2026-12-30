/** @file 只负责选择、定位和投放模板，不绑定奖励种类。 */
import type { Game } from '../game.ts'
import type { Gate, Point, Rect } from './model.ts'
import type { Entity } from './objects.ts'
import { copyValue, type SaveValue } from '../events/memory.ts'
import { openGround, type GroundSearch } from './ground.ts'

/** @brief 一项相对权重。未填 prefab 代表有效的空结果。 */
export interface DropEntry extends Gate {
  weight?: number
  prefab?: string
  data?: SaveValue
}

/** @brief 可在投放前改写候选表、中心与最大搜索半径。 */
export interface DropRequest {
  readonly game: Game
  readonly room: string
  readonly id: string
  at: Point
  radius: number
  from?: Point
  avoid?: Rect[]
  entries: DropEntry[]
}

/** @brief 实际投放、空抽、未通过放置校验、取消、出错或忙碌。 */
export type DropResult = 'spawned' | 'empty' | 'blocked' | 'cancelled' | 'invalid' | 'busy'

/** @brief 投放的可编辑请求与结算。以拟投放物的 id 为目标。 */
export interface DropEvents {
  /** @brief 按剧情条件过滤并抽样之前。取消不消耗随机数。 */
  'drop:before': DropRequest
  /** @brief 报告抽取和放置结果。物件仍存在时附带实例描述。 */
  'drop:result': { game: Game; id: string; room: string; result: DropResult; instance?: Entity }
}

function choose({ game, room, id, entries, at, radius, from, avoid }: DropRequest): DropResult {
  const { world, events } = game
  if (!id || typeof id !== 'string' || id.length > 256) throw RangeError('掉落物标识无效')
  if (world.room.npcs?.some((n) => n.id === id)) return 'blocked'
  const pos = openGround(world.room, at, { radius, from, avoid }, world.npcs)
  if (!pos) return 'blocked'
  const allowed = entries.filter((entry) => world.allows(entry))
  const chosen = events.dice.pick(allowed, (e) => e.weight ?? 1)
  if (!chosen || chosen.prefab === undefined) return 'empty'
  const { prefab, data } = chosen
  return world.spawn({ room, id, prefab, ...pos, data }) ? 'spawned' : 'blocked'
}

export function resolveDrop(
  game: Game,
  id: string,
  at: Point,
  pool: readonly DropEntry[],
  search: number | GroundSearch,
): DropResult {
  const { world, events } = game
  const room = world.room.id,
    scene = world.scene
  const busy = () => game.scope.disposed || scene.disposed || !!game.battle || !!world.encounter
  if (busy()) return 'busy'
  let request: DropRequest
  try {
    const { radius = 48, from, avoid } = typeof search === 'number' ? { radius: search } : search
    request = {
      game,
      id,
      room,
      at: { x: at.x, y: at.y },
      radius,
      ...(from !== undefined ? { from: { x: from.x, y: from.y } } : {}),
      ...(avoid !== undefined ? { avoid: avoid.map(({ x, y, w, h }) => ({ x, y, w, h })) } : {}),
      entries: pool.map((row) => ({
        ...row,
        ...(row.data === undefined ? {} : { data: copyValue(row.data) }),
      })),
    }
  } catch (error) {
    game.diagnostics.fault('drop', 'Loot.drop', error, id, events.current)
    events.emit('drop:result', { game, room, id, result: 'invalid' }, id)
    return 'invalid'
  }
  const before = events.emit('drop:before', request, id)
  return events.causedBy(before.id, () => {
    let result: DropResult = 'cancelled'
    try {
      if (!before.cancelled && !busy()) {
        result = choose({ ...request, game, room, id })
      }
    } catch (error) {
      game.diagnostics.fault('drop', 'Loot.drop', error, id, before.id)
      result = 'invalid'
    }
    const instance = result === 'spawned' ? world.entity(id, room) : undefined
    events.emit('drop:result', { game, room, id, result, instance }, id)
    return result
  })
}
