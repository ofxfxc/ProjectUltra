/** @file 时间轴试跑器。保留已走过的输入序列，在改动弹幕后按相同输入重新计算碰撞。 */
import { WaveRun, type WaveTape, type Point, type InputRun } from '../../../engine/index.ts'
import { buttons, controls } from '../../../engine/replay/tape.ts'
import { makeGame } from '../../project/game.ts'
import type { Draft } from '../../project/draft.ts'
import type { Chart, Mark } from '../../project/chart/model.ts'
import type { ChartEvent } from '../../project/chart/events.ts'
import type { Impact } from '../../project/chart/aim.ts'

export interface Reaction {
  at: number
  last: number
  count: number
  impact?: Impact
}
export type Steering = { held: ReadonlySet<string>; pointer?: Point }

/** @brief 不使用编辑器或游戏当前正在运行的实例。只读取经校验的本地录像。 */
export class Simulator {
  private readonly draft: Draft
  private readonly index: number
  private chart: Chart
  private input: (InputRun | undefined)[] = []
  private live = false
  private chime: (m: Mark) => void
  readonly events = new Map<string, Reaction>()
  run: WaveRun

  constructor(draft: Draft, index: number, chart: Chart, chime: (m: Mark) => void, tape?: WaveTape) {
    this.draft = draft
    this.index = index
    this.chart = chart
    this.chime = chime
    if (tape)
      for (const row of tape.runs) {
        for (let i = 0; i < row[0] && this.input.length < 3600; i++) this.input.push(row)
      }
    this.run = this.create()
  }
  get recorded() {
    return this.input.length > 0
  }
  get length() {
    return Math.round(this.run.arena.duration * 1000)
  }
  get frame() {
    return this.run.frames
  }
  get time() {
    return Math.min(this.length, (this.frame * 1000) / 60)
  }
  get done() {
    return this.run.done
  }

  private create() {
    const { draft, index, chart } = this
    this.events.clear()
    const waves = draft.waves.slice()
    waves[index] = { ...waves[index], chart }
    const game = makeGame({ ...draft, waves })
    const run = new WaveRun(game, 'dusk', index)
    run.arena.scope.on('user:pier.cued', ({ data }) => {
      const { cue, impact, result, arena } = data as ChartEvent
      if (result === 'blocked' || arena !== run.arena) return
      const last = arena.globalTime * 1000
      const previous = this.events.get(cue.id)
      this.events.set(cue.id, {
        at: previous?.at ?? last,
        last,
        count: (previous?.count ?? 0) + 1,
        impact,
      })
      if (this.live && cue.kind === 'mark' && cue.sound !== 'none') this.chime(cue)
    })
    return run
  }

  reset(chart = this.chart, forget = false) {
    if (forget) this.input = []
    this.run.dispose()
    this.chart = chart
    this.run = this.create()
  }
  /** @brief 跳转静音。试躲时从当前帧重录，保留之前的路径。 */
  next(hear = false, move?: Steering) {
    if (this.done) return false
    const n = this.frame
    this.live = hear
    if (move) {
      const mask = buttons(move.held)
      const p = move.pointer
      this.input[n] = p ? [1, mask, p.x, p.y] : [1, mask]
      this.input.length = n + 1
    }
    const row = this.input[n]
    const keys = row && controls(row)
    return this.run.step(keys?.held, keys?.pointer)
  }
  /** @brief 调用方提供每批的截止条件，确保长谱定位可以取消、抢占和改写目标。 */
  seek(goal: number, yieldNow: () => boolean = () => false) {
    if (goal < this.frame) this.reset()
    while (this.frame < goal && !this.done) {
      this.next()
      if (yieldNow()) break
    }
    return this.frame >= goal || this.done
  }
  dispose() {
    this.run.dispose()
  }
}
