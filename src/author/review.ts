/** @file 用本地项目的实际波次重新核验一个输入片段。 */
import { WaveRun, type WaveMark, type WaveTape, type Project, type Contact } from '../engine/index.ts'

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
 * @details 同步执行最多五分钟的模拟帧。界面播放长片段时请分批执行 WaveRun.step。
 */
export function reviewWave(project: Project, data: unknown): WaveReview {
  const run = WaveRun.replay(project, data)
  try {
    const contacts: WaveReview['contacts'] = {}
    while (run.step()) {
      for (const event of run.arena.contacts) contacts[event.kind] = (contacts[event.kind] ?? 0) + 1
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
