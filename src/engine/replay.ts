/** @file 训练波次的确定性录制与回放，逻辑与浏览器文件 API 独立。 */
import { Game, type Project } from './game.ts'
import { createArena } from './encounter.ts'
import type { Arena, Point } from './arena.ts'
import {
  checkWave,
  readTape,
  record,
  controls,
  limit,
  matches,
  type InputRun,
  type WaveTape,
  type WaveMark,
} from './replay/tape.ts'
export type { InputRun, WaveTape, WaveMark } from './replay/tape.ts'

const none = new Set<string>()

/** @brief 从独立遭遇开头运行一波。固定 60 Hz 输入、120 Hz 物理，每次录制至多五分钟。 */
export class WaveRun {
  readonly project: Project
  readonly encounter: string
  readonly wave: number
  readonly arena: Arena
  private readonly output: InputRun[] = []
  private source?: WaveTape
  private row = 0
  private offset = 0
  private tick = 0
  private damageCount = 0

  /** @brief 创建新的录制器。每次都调用项目波次工厂，确保闭包状态不与剧情或前一轮共享。 */
  constructor(project: Project, encounter: string, wave: number) {
    checkWave(project, encounter, wave)
    this.project = project
    this.encounter = encounter
    this.wave = wave
    const { spec, combat } = new Game(project).encounter(encounter)
    this.arena = createArena(spec.waves[wave](wave, combat), combat)
  }

  /** @brief 复制并校验输入后，从指定的本地项目开始回放。未知版本或不匹配项目会抛出异常。 */
  static replay(project: Project, data: unknown) {
    const tape = readTape(project, data)
    const run = new WaveRun(project, tape.encounter, tape.wave)
    run.source = tape
    return run
  }

  /** @brief 已经执行的帧数。暂停和界面绘制不占帧。 */
  get frames() {
    return this.tick
  }
  /** @brief 回放时的总帧数。录制时尚未确定。 */
  get total() {
    return this.source?.frames
  }
  /** @brief 本次累计受击次数。 */
  get hits() {
    return this.damageCount
  }
  /** @brief true 表示当前由录像控制输入。 */
  get replaying() {
    return !!this.source
  }
  /** @brief 到达录像末尾、波次结束或达到时长限制。 */
  get done() {
    return !this.arena.remaining || this.tick >= (this.source?.frames ?? limit)
  }
  /** @brief 仅在回放完成后，报告顺序执行帧数和结束摘要是否相符。 */
  get verified() {
    if (!this.source || !this.done) return
    return this.tick === this.source.frames && matches(this.result, this.source.result)
  }

  /** @brief 当前帧可观察的战场摘要。 */
  get result(): WaveMark {
    const a = this.arena
    return {
      time: a.time,
      x: a.x,
      y: a.y,
      hits: this.hits,
      grazes: a.graze.count,
      saved: a.graze.saved,
      tp: a.tp,
      emitted: a.emitted,
      active: a.bullets.length,
      jumps: a.jumps,
    }
  }

  /** @brief 推进一帧。回放时忽略外部输入，完成后返回 false。 */
  step(held: ReadonlySet<string> = none, pointer?: Point) {
    if (this.done) return false
    if (this.source) {
      const run = this.source.runs[this.row]
      const input = controls(run)
      held = input.held
      pointer = input.pointer
      if (++this.offset === run[0]) {
        this.offset = 0
        this.row++
      }
    } else record(this.output, held, pointer)
    this.arena.update(1 / 60, held, pointer)
    for (const event of this.arena.contacts) if (event.kind === 'hit') this.damageCount++
    this.tick++
    return true
  }

  /** @brief 导出至当前帧的录制，或回放使用的完整输入。尚未录下任何帧时返回 undefined。 */
  tape(): WaveTape | undefined {
    if (this.source) return readTape(this.project, this.source)
    if (!this.tick) return
    return readTape(this.project, {
      format: 'ultra.wave/1',
      project: this.project.id,
      encounter: this.encounter,
      wave: this.wave,
      frames: this.tick,
      runs: this.output,
      result: this.result,
    })
  }
}
