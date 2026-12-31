/** @file 条件预演。临时世界只改进度，试用对象改在采样副本中，不调用真实交互。 */
import type { Direction, Game, Point, NpcStatus } from '../../../engine/index.ts'
import { patchKeys, type PatchKey } from '../../project/ground.ts'
import { gateName } from '../../project/ground-story.ts'
import { observation, type ObservationFrame } from '../../project/logic/facts.ts'
import { watchId } from '../../project/logic/topics.ts'
import type { Fact } from '../../project/logic/model.ts'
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
  companions: ObservationFrame['companions']
  state: Step = ''
  readonly stances = new Map<string, Step>()
  readonly journeys = new Map<string, NpcStatus>()

  constructor(game: Game) {
    this.game = game
    const frame = observation(game)
    this.stock = frame.stock
    this.companions = frame.companions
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
    this.stances.clear()
    this.journeys.clear()
    this.key = this.state = ''

    this.moving = this.held = false
    for (const k of patchKeys) this.flag(k, this.original.has(k))
    const frame = observation(this.game)
    this.stock = frame.stock
    this.companions = frame.companions
    this.shot = frame.shot
  }
  read(tests: readonly Fact[] = [], assumed?: ReadonlyMap<number, number>): ObservationFrame {
    const keys = this.key ? [this.key] : []
    const frame = observation(this.game, {
      held: new Set(keys),
      pressed: new Set(this.held ? [] : keys),
    })
    for (const [id, pose] of this.pose) {
      const actor = frame.actors.get(id)
      if (actor) Object.assign(actor, pose)
    }
    if (assumed?.size) frame.recent = simulatedEvents(tests, assumed)
    const patrol = frame.patrol
    const state = this.state
    return {
      ...frame,
      companions: this.companions,
      shot: this.shot,
      moving: this.moving,
      stock: this.stock,
      quantity: (q) => {
        const simulated = assumed?.get(tests.indexOf(q))
        if (simulated !== undefined && Number.isSafeInteger(simulated) && simulated >= 0)
          return simulated
        return q.product === 'tea' && q.place === 'pocket' ? this.stock.bag : frame.quantity(q)
      },
      patrol: (id) => (state && id === 'stray' ? state : this.stances.get(id) || patrol(id)),
      journey: (id) => this.journeys.get(id) ?? frame.journey(id),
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

/** @brief 只给判定器临时数据。相同来源的条件能共享消息，取最近一次，不向正在编辑的房间发送。 */
export function simulatedEvents(tests: readonly Fact[], assumed: ReadonlyMap<number, number>) {
  const view = new Map<string, number>()
  for (const [i, ms] of assumed) {
    const source = tests[i]
    if (source?.type !== 'heard' || !Number.isFinite(ms) || ms < 0) continue
    for (const t of tests) {
      if (
        t.type !== 'heard' ||
        t.topic !== source.topic ||
        (t.actor !== '*' && t.actor !== source.actor)
      )
        continue
      if (ms > 0 && ms >= t.within) continue
      const key = watchId(t)
      view.set(key, Math.min(view.get(key) ?? Infinity, ms / 1000))
    }
  }
  return view
}
