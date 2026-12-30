/** @file 给创作页、TypeScript 工程和插件相同的轨道执行事件。 */
import type { GameScope, Listen, Signal } from '../engine/index.ts'
import type { ChartEvent, Played } from './events.ts'
import { kinds } from './model.ts'

/** @brief before 可以取消或调整本次动作。after 只报告进入执行阶段的动作。 */
export interface ChartStages {
  before: ChartEvent & { result?: never }
  after: ChartEvent & { result: Played }
}

/** @brief 订阅任意轨道请求或执行结果。过滤、优先级、概率、冷却与普通作用域事件相同。
 * @param scope 使用战斗或弹幕的作用域即可随它释放。
 * @param stage before 对应 user:pier.cue，after 对应 user:pier.cued。
 * @param run 同步回调。before 修改当前的 data.cue，不会影响下一次重复。
 * @param options 用 target 指定轨道 ID。用 when 筛选演员、波次或其他条件。
 * @return 提前取消订阅的函数。
 */
export function onCue<K extends keyof ChartStages>(
  scope: GameScope,
  stage: K,
  run: (e: Signal<ChartStages[K]>) => void,
  options: Omit<Listen<ChartStages[K]>, 'scope'> = {},
) {
  const { when, ...base } = options
  const before = stage === 'before'
  // 同名 user: 频道也能从 JSON 剧本发送。先检查战场归属，再消耗 once、概率和冷却。
  return scope.on(before ? 'user:pier.cue' : 'user:pier.cued', (e) => run(e as Signal<ChartStages[K]>), {
    ...base,
    when(e) {
      const d = e.data as ChartEvent | undefined
      if (
        !d ||
        d.arena?.events !== scope.events ||
        !d.cue ||
        e.target !== d.cue.id ||
        !kinds.includes(d.cue.kind) ||
        !Number.isSafeInteger(d.part)
      )
        return false
      if (
        before
          ? d.result !== undefined
          : d.result !== 'applied' && d.result !== 'partial' && d.result !== 'blocked'
      )
        return false
      return !when || when(e as Signal<ChartStages[K]>)
    },
  })
}
