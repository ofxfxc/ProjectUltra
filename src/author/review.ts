/** @file 用本地项目的实际波次重新核验一个输入片段。 */
import {
  WaveRun,
  type WaveMark,
  type WaveTape,
  type Project,
  type Contact,
  type Plugin,
} from '../engine/index.ts'
import { synchronous } from '../engine/events/diagnostics.ts'

/** @brief 回放校验环境。扩展由调用者指定，输入文件不含可执行代码。 */
export interface ReviewOptions {
  /** @brief 本次校验明确启用的可信插件，退出或回调抛错都会释放。 */
  extensions?: readonly Plugin[]
  /** @brief 同步接收接触快照。帧号从 1 开始，可传给 WaveRun.replay 定位到接触刚发生后的画面。 */
  onContact?: (frame: number, contact: Readonly<Contact>) => void
}

/** @brief 验收记录。短片段也可能摘要相符，检查无伤示范时还应检查 complete。 */
export interface WaveReview {
  /** @brief 校验并清理过的原始输入与预期结果。 */
  tape: WaveTape
  /** @brief 在本地项目中实测的结束摘要。 */
  actual: WaveMark
  /** @brief 从头播放到波次自然结束，包括擦弹减时。 */
  complete: boolean
  /** @brief 执行的帧数和结束摘要均与录像相符。 */
  verified: boolean
  /** @brief 每类接触的实际次数。未出现的事件不占键。 */
  contacts: Partial<Record<Contact['kind'], number>>
}

/**
 * @brief 在独立练习中完整回放，供作者在测试或打包时检查关卡改动。
 * @param project 本地可信的脚本与遭遇定义。
 * @param data 由 WaveRun.tape 导出的对象。回放只提供动作，格式无效会抛出 RangeError。
 * @param options 可逐帧收集受击、擦弹等接触。回调出错时中止验收并将异常交还调用者。
 * @details 同步执行最多五分钟的模拟帧。界面播放长片段时请分批执行 WaveRun.step。
 */
export function reviewWave(project: Project, data: unknown, options: ReviewOptions = {}): WaveReview {
  const { extensions, onContact } = options
  const run = WaveRun.replay(project, data, 0, extensions)
  try {
    const contacts: WaveReview['contacts'] = {}
    while (run.step()) {
      for (const event of run.arena.contacts) {
        contacts[event.kind] = (contacts[event.kind] ?? 0) + 1
        if (onContact) synchronous(onContact(run.frames, Object.freeze({ ...event })))
      }
    }
    return {
      tape: run.tape()!,
      actual: run.result,
      complete: run.arena.remaining === 0,
      verified: run.verified === true,
      contacts,
    }
  } finally {
    run.dispose()
  }
}
