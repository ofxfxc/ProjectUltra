/** @file 在不同队伍或关卡之间复用操作，先验证原场，再在接收场实录。 */
import { WaveRun, type Project, type Plugin, type WaveTape } from '../engine/index.ts'
import { controls, limit } from '../engine/replay/tape.ts'
import { reviewWave, type WaveReview } from './review.ts'

/** @brief 只有调用者可以指定目标及扩展。文件不参与选择代码。 */
export interface TransferOptions {
  /** @brief 目标遭遇。省略时沿用来源的编号。 */
  encounter?: string
  /** @brief 接收波次的零基序号。 */
  wave?: number
  /** @brief 只为校验原始输入安装的可信扩展。 */
  sourceExtensions?: readonly Plugin[]
  /** @brief 只在实录时安装的目标扩展。 */
  targetExtensions?: readonly Plugin[]
  /** @brief 目标场较长时，最多补多少帧的松键输入。默认 0。未完成的源片段一律不补帧。 */
  idleFrames?: number
}
/** @brief 原摘要不符时只报告源场结果，不执行目标场。 */
export interface WaveTransfer {
  source: WaveReview
  /** @brief 目标场实际接受的输入和新摘要。这里的命中与擦弹可能不同。 */
  tape?: WaveTape
}
/**
 * @brief 验证一份原始练习，再把已知按键与指针依序送入另一个全新的练习场。
 * @details 不复制接触事件、增益和无伤判定。目标提前结束时截断输入，目标尚未结束时允许保留短片段。
 * @param source 产生原始记录的本地工程。
 * @param input 传给 reviewWave 的数据。
 * @param target 目标工程，不会修改运行中的游戏。
 * @param options 目标波次、可信扩展和可选的空闲输入预算。
 */
export function transferWave(
  source: Project,
  input: unknown,
  target: Project,
  options: TransferOptions = {},
): WaveTransfer {
  const idle = options.idleFrames ?? 0
  if (!Number.isSafeInteger(idle) || idle < 0 || idle > limit) throw new RangeError('补帧长度无效')
  const check = reviewWave(source, input, { extensions: options.sourceExtensions })
  if (!check.verified) return { source: check }
  const { encounter, wave, runs } = check.tape
  const run = new WaveRun(
    target,
    options.encounter ?? encounter,
    options.wave ?? wave,
    options.targetExtensions,
  )
  try {
    for (const row of runs) {
      if (run.done) break
      const { held, pointer } = controls(row)
      for (let i = 0; i < row[0] && !run.done; i++) run.step(held, pointer)
    }
    if (check.complete) for (let i = 0; i < idle && !run.done; i++) run.step()
    return { source: check, tape: run.tape() }
  } finally {
    run.dispose()
  }
}
