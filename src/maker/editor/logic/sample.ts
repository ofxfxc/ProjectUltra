/** @file 条件预演。临时世界只改进度，试用对象改在采样副本中，不调用真实交互。 */
import type { Direction, Game, Point } from '../../../engine/index.ts'
import { patchKeys, type PatchKey } from '../../project/ground.ts'
import { gateName } from '../../project/ground-story.ts'
import { observation, type ObservationFrame } from '../../project/logic/facts.ts'
import type { keys, states } from '../../project/logic/model.ts'

type Press = (typeof keys)[number] | ''
type Step = (typeof states)[number] | ''

/** @brief 在独立的游戏实例上覆写本次取样。按键区分首次按下和持续按住。 */
export class Sample {
  readonly game: Game
  readonly pose = new Map<string, Point & { dir: Direction }>()
  private readonly original = new Set<PatchKey>()
  stock: ObservationFrame['stock']
  shot?: string
  moving = false
  key: Press = ''
  held = false
  escort: ObservationFrame['escort']
  state: Step = ''

  constructor(game: Game) {
    this.game = game
    const frame = observation(game)
    this.stock = frame.stock
    this.shot = frame.shot
    for (const k of patchKeys) if (this.on(k)) this.original.add(k)
  }
  on(k: PatchKey) {
    return this.game.world.has(gateName(k))
  }
  flag(k: PatchKey, value: boolean) {
    if (this.on(k) === value) return
    const flag = gateName(k)
    this.game.world.record(value ? { set: flag } : { clear: flag })
  }
  reset() {
    this.pose.clear()
    this.key = this.state = ''
    this.escort = undefined
    this.moving = this.held = false
    for (const k of patchKeys) this.flag(k, this.original.has(k))
    const frame = observation(this.game)
    this.stock = frame.stock
    this.shot = frame.shot
  }
  read(): ObservationFrame {
    const keys = this.key ? [this.key] : []
    const frame = observation(this.game, {
      held: new Set(keys),
      pressed: new Set(this.held ? [] : keys),
    })
    for (const [id, pose] of this.pose) {
      const actor = frame.actors.get(id)
      if (actor) Object.assign(actor, pose)
    }
    const patrol = frame.patrol
    const state = this.state
    return {
      ...frame,
      escort: this.escort ?? frame.escort,
      shot: this.shot,
      moving: this.moving,
      stock: this.stock,
      patrol: (id) => (state && id === 'stray' ? state : patrol(id)),
    }
  }
  place(id: string, at: Partial<Point & { dir: Direction }>) {
    const base = this.pose.get(id) ?? this.read().actors.get(id)
    if (!base) return false
    const { x, y, dir } = { ...base, ...at }
    this.pose.set(id, {
      x: Math.max(0, Math.min(767, Math.round(x))),
      y: Math.max(0, Math.min(431, Math.round(y))),
      dir,
    })
    return true
  }
}
