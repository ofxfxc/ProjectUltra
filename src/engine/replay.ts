/** @file 训练波次的确定性录制与回放，逻辑与浏览器文件 API 独立。 */
import { advanceTime, routeActivity, topActivity } from './events/index.ts'
import type { Plugin } from './plugins.ts'
import { Game, type Project } from './game.ts'
import { practiceArena, practiceTop } from './encounter.ts'
import type { Arena, Point } from './arena.ts'
import {
  checkWave,
  readTape,
  record,
  buttons,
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
  /** @brief 创建时已明确安装的扩展。不会写进输入文件，也不随其他游戏实例的热装卸变化。 */
  readonly extensions: readonly Plugin[]
  private readonly host: Game
  private lastButtons = 0
  private readonly output: InputRun[] = []
  private source?: WaveTape
  private row = 0
  private offset = 0
  private tick = 0
  private damageCount = 0

  /** @brief 创建新的录制器。每次都调用项目波次工厂，确保闭包状态不与剧情或前一轮共享。 */
  constructor(project: Project, encounter: string, wave: number, extensions: readonly Plugin[] = []) {
    checkWave(project, encounter, wave)
    this.project = project
    this.encounter = encounter
    this.wave = wave
    this.extensions = Object.freeze([...extensions])
    this.host = new Game(project, undefined, undefined, {
      role: 'practice',
      extensions: this.extensions,
    })
    try {
      const { spec, combat, scope } = this.host.encounter(encounter)
      this.arena = practiceArena(spec, combat, wave, scope)
    } catch (error) {
      this.host.dispose()
      throw error
    }
  }

  /** @brief 结束此次试跑，释放所有项目脚本、扩展和外部监听。已录制的输入仍可导出。 */
  dispose() {
    this.host.dispose()
  }

  /**
   * @brief 校验并复制本地项目的输入，建立独立回放。
   * @param extensions 本地已信任的运行时扩展。不会从回放文件加载脚本。
   * @param frame 从头静默执行的帧数。0 表示第一帧之前。项目变更导致波次提前结束时停在实际末帧。
   * @details 定位会重现脚本的闭包、随机序列和按键边沿。长录像可从 0 开始分批调用 step。
   */
  static replay(project: Project, data: unknown, frame = 0, extensions: readonly Plugin[] = []) {
    const tape = readTape(project, data)
    if (!Number.isSafeInteger(frame) || frame < 0 || frame > tape.frames)
      throw new RangeError('回放定位超出帧范围')
    const run = new WaveRun(project, tape.encounter, tape.wave, extensions)
    run.source = tape
    try {
      while (run.frames < frame && !run.done) run.step()
      return run
    } catch (error) {
      run.dispose()
      throw error
    }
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
  /** @brief 刚执行的游戏动作与指针位置。返回副本，外部调试工具可以安全地标注或修改它。 */
  get lastInput() {
    const row = this.source
      ? this.source.runs[this.offset ? this.row : this.row - 1]
      : this.output.at(-1)
    if (!row) return
    const { held, pointer } = controls(row)
    return { held, pointer }
  }
  /** @brief 是否仍可从当前回放位置继续录制。短片段放完后只要波次未结束就能接手。 */
  get canTakeOver() {
    return !this.host.scope.disposed && !!this.source && this.tick < limit && this.arena.remaining > 0
  }
  /**
   * @brief 原地从回放切换为录制，保留已经执行的输入前缀与完整战场。无可操作帧时返回 false。
   * @details 在连续长按中间切换只保留已执行的长度。下一次 step 使用调用方传入的真实按键。
   */
  takeOver() {
    const tape = this.source
    if (!tape || !this.canTakeOver) return false
    for (let i = 0; i < this.row; i++) this.output.push(tape.runs[i])
    if (this.offset) {
      const row = tape.runs[this.row]
      this.output.push(row.length === 4 ? [this.offset, row[1], row[2], row[3]] : [this.offset, row[1]])
    }
    this.source = undefined
    this.row = this.offset = 0
    return true
  }
  /** @brief 到达录像末尾、波次结束或达到时长限制。 */
  get done() {
    return (
      this.host.scope.disposed || !this.arena.remaining || this.tick >= (this.source?.frames ?? limit)
    )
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
    } else {
      record(this.output, held, pointer)
      // 录制也只喂给脚本可回放的六种操作，避免 F3、快捷键等改变结果。
      held = controls(this.output.at(-1)!).held
    }
    const mask = buttons(held)
    const pressed = controls([1, mask & ~this.lastButtons]).held
    this.lastButtons = mask
    const events = this.arena.events
    if (topActivity(events)) {
      this.arena.contacts.length = 0
      routeActivity(
        events,
        1 / 60,
        held,
        pressed,
        pointer && { x: pointer.x, y: pointer.y + practiceTop },
      )
      this.tick++
      return true
    }
    advanceTime(events, 1 / 60, 'practice')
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
