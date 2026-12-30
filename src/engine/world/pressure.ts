/** @file 脚底受阻的来源与持续时间。只观察实际被拒绝的运动，不让查询本身触发机关。 */
import type { GameScope } from '../events/game-events.ts'
import type { Board } from '../tiles/board.ts'
import type { TileCell } from '../tiles/surface.ts'
import type { World } from '../world.ts'
import { objectBody, occupied } from './body.ts'
import type { Direction, NPC, Point, Rect, Room } from './model.ts'
import { screen, wall } from './terrain.ts'

/** @brief 物件用实例 ID。格子用图层名。静态地形用指定名或矩形坐标。边界用方向名。 */
export type Obstacle =
  | { kind: 'edge'; id: Direction; rect: Rect }
  | { kind: 'wall' | 'npc'; id: string; rect: Rect }
  | { kind: 'tile'; id: string; rect: Rect; cell: TileCell }

/** @brief 主角从 at 沿 direction 试图走到 attempt，被 obstacle 阻挡。按轴独立计时，单位秒。 */
export interface Pressure {
  readonly world: World
  readonly obstacle: Obstacle
  readonly direction: Direction
  readonly at: Point
  readonly attempt: Point
  readonly phase: 'begin' | 'hold' | 'end'
  readonly dt: number
  readonly duration: number
}

function copy({ x, y, w, h }: Rect) {
  return { x, y, w, h }
}

/** @internal 与 Party.move 使用相同的地形、出界和物件碰撞规则。 */
export function probe(
  room: Room,
  board: Board,
  npcs: readonly NPC[],
  point: Point,
  from?: Point,
): Obstacle | undefined {
  const bounds = room.bounds ?? screen
  const { x, y } = point
  const edge =
    x < bounds.x
      ? 'left'
      : x > bounds.x + bounds.w
        ? 'right'
        : y < bounds.y
          ? 'up'
          : y > bounds.y + bounds.h
            ? 'down'
            : undefined
  if (edge) return { kind: 'edge', id: edge, rect: copy(bounds) }
  const r = wall(room, point)
  if (r) {
    const cell = board.blocker(r, point)
    if (cell)
      return { kind: 'tile', id: cell.layer, rect: board.bounds(cell.layer, cell.col, cell.row)!, cell }
    return { kind: 'wall', id: r.id ?? [r.x, r.y, r.w, r.h].join(','), rect: copy(r) }
  }
  const npc = npcs.find((n) => occupied(point, n) && (!from || !occupied(from, n)))
  if (npc) return { kind: 'npc', id: npc.id, rect: objectBody(npc) }
}

type Attempt = Pick<Pressure, 'direction' | 'at' | 'attempt'>
type Block = Pick<Pressure, 'direction' | 'at' | 'attempt' | 'obstacle' | 'duration'>
function matches(a: Obstacle, b: Obstacle) {
  if (a.id !== b.id || a.kind !== b.kind) return false
  if (a.kind === 'tile' && b.kind === 'tile')
    return a.cell.col === b.cell.col && a.cell.row === b.cell.row && a.cell.value === b.cell.value
  return true
}

/** @internal 在二轴移动和队形采样结束后才发布事件。换房、读档或解除监听后丢弃旧接触。 */
export class PressureWatch {
  private owner?: GameScope
  private x?: Attempt
  private y?: Attempt
  private held: { x?: Block; y?: Block } = {}
  begin(owner?: GameScope) {
    if (owner !== this.owner) {
      this.owner = owner
      this.held = {}
    }
    this.x = undefined
    this.y = undefined
    return owner ? this.blocked : undefined
  }
  private readonly blocked = (from: Point, attempt: Point) => {
    const at = { x: from.x, y: from.y }
    if (from.x !== attempt.x) this.x = { at, attempt, direction: attempt.x < from.x ? 'left' : 'right' }
    else this.y = { at, attempt, direction: attempt.y < from.y ? 'up' : 'down' }
  }

  finish(world: World, board: Board, npcs: readonly NPC[], dt: number, interrupted: () => boolean) {
    if (!this.owner || this.owner.disposed || dt <= 0) return
    const room = world.room
    const emit = (p: Block, phase: Pressure['phase']) => {
      world.events.emit(
        'world:pressure',
        Object.freeze({ world, ...p, phase, dt: phase === 'end' ? 0 : dt }),
        p.obstacle.id,
      )
      return interrupted() || world.room !== room
    }
    for (const axis of ['x', 'y'] as const) {
      const pos = this[axis]
      const last = this.held[axis]
      const obstacle = pos && probe(room, board, npcs, pos.attempt, pos.at)
      const held =
        last && pos && obstacle && last.direction === pos.direction && matches(last.obstacle, obstacle)
      if (last && !held) {
        delete this.held[axis]
        if (emit(last, 'end')) return
      }
      if (!pos || !obstacle) continue
      if (obstacle.kind === 'tile') Object.freeze(obstacle.cell)
      Object.freeze(obstacle.rect)
      Object.freeze(obstacle)
      Object.freeze(pos.at)
      Object.freeze(pos.attempt)
      const current = (this.held[axis] = {
        ...pos,
        obstacle,
        duration: (held ? last!.duration : 0) + dt,
      })
      if (emit(current, held ? 'hold' : 'begin')) return
    }
  }
}
