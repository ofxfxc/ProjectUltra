/** @file 把拾取动作连接到地图物件与奖励事务。对象模板和图像由作品决定。 */
import type { Reward } from '../campaign.ts'
import { Exclusive } from '../events/exclusive.ts'
import type { Game } from '../game.ts'
import type { GroundSearch } from './ground.ts'
import { resolveDrop, type DropEntry, type DropResult, type DropEvents } from './drops.ts'
import type { NPC, Point } from './model.ts'

/** @brief 拾取是否成功。满栈、取消、无效请求及目标已改变都不发奖励。 */
export type PickupResult = 'taken' | 'full' | 'missing' | 'changed' | 'cancelled' | 'invalid' | 'busy'

/** @brief 可替换奖励或改变道具、备用装备各自的单种堆叠上限。 */
export interface PickupRequest {
  readonly game: Game
  readonly npc: Readonly<NPC>
  reward: Reward
  limit?: number
}

/** @brief 拾取过程的拦截和结果。按对象 ID 过滤。 */
export interface LootEvents extends DropEvents {
  /** @brief 物件仍可见时调整奖励和上限，或取消本次领取。 */
  'pickup:before': PickupRequest
  /** @brief 领取结果。成功时库存与场景已经同时生效。 */
  'pickup:result': PickupRequest & { result: PickupResult }
}

type Grant = (value: Reward, together: (credit: () => boolean) => boolean) => boolean

function fits(game: Game, r: Reward, limit = Number.MAX_SAFE_INTEGER) {
  const count = r.count ?? 1
  return (
    (r.item === undefined ||
      (game.stock.count(r.item) <= limit - count && !!game.stock.plan(r.item, count))) &&
    (r.gear === undefined || game.gear[r.gear] <= limit - count) &&
    game.gold <= Number.MAX_SAFE_INTEGER - (r.gold ?? 0)
  )
}

/** @brief 游戏的掉落和拾取服务，由 game.loot 访问。 */
export class Loot {
  private readonly game: Game
  private readonly grant: Grant
  private readonly taking = new Exclusive()
  private readonly dropping = new Exclusive()
  /** @internal */
  constructor(game: Game, grant: Grant) {
    this.game = game
    this.grant = grant
  }

  /** @brief 由游戏随机流按条件和权重投放一个物件，寻找附近可行走的落点。 */
  drop(
    id: string,
    at: Point,
    entries: readonly DropEntry[],
    search: number | GroundSearch = 48,
  ): DropResult {
    return this.dropping.run<DropResult>(this.game.events, 'Loot.drop', 'busy', () =>
      resolveDrop(this.game, id, at, entries, search),
    )
  }

  /** @brief 领取当前房间的一个可见物件。距离由交互系统或调用方决定。 */
  take(id: string, reward: Reward, limit?: number): PickupResult {
    const game = this.game
    const { world, events } = game
    const scene = world.scene
    const busy = () => !!game.battle || !!world.encounter || game.scope.disposed || scene.disposed
    if (busy()) return 'busy'
    const target = world.room.npcs?.find((n) => n.id === id)
    const visible = () =>
      target && world.allows(target) && (!target.hiddenBy || !world.has(target.hiddenBy))
    if (!target || !visible()) return 'missing'
    const npc = world.npcs.find((n) => n.id === id)
    if (!npc) return 'missing'
    const request: PickupRequest = { game, npc, reward: { ...reward }, limit }
    return this.taking.run<PickupResult>(events, 'Loot.take', 'busy', () => {
      const signal = events.emit('pickup:before', request, id)
      return events.causedBy(signal.id, () => {
        let result: PickupResult = 'cancelled'
        try {
          if (!signal.cancelled) {
            const current = () => !busy() && !!visible() && !!world.room.npcs?.includes(target)
            result = this.redeem(target, request, current)
          }
        } catch (error) {
          game.diagnostics.fault('pickup', 'Loot.take', error, id, signal.id)
          result = 'invalid'
        }
        events.emit('pickup:result', { ...request, game, npc, result }, id)
        return result
      })
    })
  }
  private redeem(target: NPC, request: PickupRequest, current: () => boolean): PickupResult {
    const { limit, reward } = request
    if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 0))
      throw RangeError('拾取上限必须是非负整数')
    if (
      !reward ||
      typeof reward !== 'object' ||
      (reward.gold === undefined &&
        reward.gear === undefined &&
        reward.item === undefined &&
        reward.heal !== true)
    )
      throw RangeError('拾取奖励为空')
    if (
      (reward.heal !== undefined && typeof reward.heal !== 'boolean') ||
      reward.gold === null ||
      reward.count === null
    )
      throw RangeError('拾取奖励无效')
    const value = Object.freeze({ ...reward })
    if (!current()) return 'changed'
    request.reward = value
    let rejected: PickupResult = 'cancelled'
    const ready = () => {
      if (!current()) rejected = 'changed'
      else if (!fits(this.game, value, limit)) rejected = 'full'
      else return true
      return false
    }
    const done = this.grant(
      value,
      (credit) =>
        ready() &&
        this.game.world.claim(target.id, (before) => {
          if (before !== target || !ready()) return false
          return credit()
        }),
    )
    return done ? 'taken' : !current() ? 'changed' : rejected
  }
}
