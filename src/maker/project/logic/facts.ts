/** @file 事件编辑器和游戏共同使用的只读判定。站位取脚底世界坐标，转动镜头不改变角色视野。 */
import {
  sceneSubjects,
  worldCamera,
  canSee,
  type Subject,
  type WorldInput,
  type Game,
} from '../../../engine/index.ts'
import { gardenKind } from '../../../kit/index.ts'
import { available, findItem } from './stock.ts'
import type { Quantity } from './cargo.ts'
import { tradeRoute } from './receipts.ts'
import { watchId } from './topics.ts'
import { groundLayer } from '../ground.ts'
import { gateName } from '../ground-story.ts'
import type { Fact, RoomRule } from './model.ts'

/** @brief 同一逻辑步只收集一次可见角色和物件。编辑器可移动副本，不接触原有角色状态。 */
export function observation(
  game: Game,
  keys?: Pick<WorldInput, 'held' | 'pressed'>,
  recent?: ReadonlyMap<string, number>,
) {
  const w = game.world
  const d = worldCamera(w)?.director
  const actors = new Map(sceneSubjects(w).map((a) => [a.id, a]))
  return {
    actors,
    recent,
    world: w,

    companions: w.followers.map((_, i) => ({
      hp: game.party[i + 1]?.hp ?? 0,
      escort: w.followerStatus(i),
    })),
    journey: (id: string) => w.npcStatus(id),
    patrol: (id: string) => w.agent(id)?.state,
    shot: d?.current,
    moving: !!d?.rig.moving,
    held: keys?.held ?? new Set<string>(),
    pressed: keys?.pressed ?? new Set<string>(),
    quantity: (q: Quantity) => available(game, q),
    stock: {
      money: game.gold,
      bag: game.bag[findItem(game, 'tea')]?.count ?? 0,
      leader: game.party[0]?.hp ?? 0,
    },
  }
}
export type ObservationFrame = ReturnType<typeof observation>

function check(row: Fact, frame: ObservationFrame) {
  const { world, actors } = frame
  switch (row.type) {
    case 'quantity':
      return frame.quantity(row) >= row.min
    case 'trade':
      return frame.recent?.has(watchId(tradeRoute(row))) ?? false
    case 'heard':
      return frame.recent?.has(watchId(row)) ?? false
    case 'escort':
      return row.state === frame.companions[(row.ally ?? 1) - 1]?.escort
    case 'always':
      return true
    case 'gate':
      return world.has(gateName(row.key))
    case 'key':
      return (row.held ? frame.held : frame.pressed).has(row.key)
    case 'stock':
      if (row.stock === 'ally') return (frame.companions[(row.ally ?? 1) - 1]?.hp ?? -1) >= row.min
      return frame.stock[row.stock] >= row.min
    case 'shot':
      return frame.shot === row.shot && (!row.settled || !frame.moving)
    case 'present':
      return actors.has(row.actor)
  }
  const a: Subject | undefined = actors.get(row.actor)
  if (!a) return false
  switch (row.type) {
    case 'area': {
      const { x, y, w, h } = row.box
      return a.x >= x && a.x < x + w && a.y >= y && a.y < y + h
    }
    case 'facing':
      return a.dir === row.dir
    case 'journey':
      return frame.journey(a.id) === row.state
    case 'patrol':
      return frame.patrol(a.id) === row.state
    case 'tile':
      return gardenKind(world.tiles.at(groundLayer, a)?.value ?? 0) === row.tile
    case 'distance':
    case 'sight': {
      const b = actors.get(row.other)
      if (!b) return false
      return row.type === 'distance'
        ? Math.hypot(b.x - a.x, b.y - a.y) <= row.radius
        : canSee({ ...a, state: 'patrol' }, { radius: row.radius, fov: row.angle }, b, world.room)
    }
  }
}
export function condition(row: Fact, frame: ObservationFrame) {
  return check(row, frame) !== !!row.not
}
/** @brief 全部、任意、恰好一个。否定应用于每一项原始判断。 */
export function matches(rule: RoomRule, frame: ObservationFrame) {
  if (!rule.enabled) return false
  let on = 0
  for (const test of rule.tests) {
    if (condition(test, frame)) on++
    else if (rule.match === 'all') return false
    if (rule.match === 'any' && on) return true
    if (rule.match === 'one' && on > 1) return false
  }
  return rule.match === 'all' || on === 1
}
