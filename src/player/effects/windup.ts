/** @file 动作采样。用结算行自身的命中时刻对齐动作、残影、音效和目标反应。 */
import { beat, impactTime, curve, type Encounter, type ActionResult } from '../../engine/index.ts'

/** @brief 当前队员行动的局部时间。age 负值表示尚未命中。frame 从蓄力到复位取 0 至 5。 */
export interface ActionPose {
  result: ActionResult
  age: number
  progress: number
  reach: number
  frame: number
}

const reach = curve(
  [0, 0, 'out'],
  [0.36, -0.16, 'in'],
  [0.72, 0.17, 'out'],
  [1, 1, 'hold'],
  [1.1, 1, 'out'],
  [1.55, 0.18, 'smooth'],
  [2, 0],
)

/** @brief 只读采样一条正在进行的行动。命中点取进度 1，收势结束为 2。 */
export function actionPose(b: Encounter): ActionPose | undefined {
  if (b.stage !== 'log') return
  const index = Math.floor(b.elapsed / beat)
  const result = b.combat.results[index]
  if (!result) return
  const impact = impactTime(result)
  const local = b.elapsed - index * beat
  const age = local - impact
  const progress = age < 0 ? local / impact : 1 + age / (beat - impact)
  const frame =
    progress < 0.28
      ? 0
      : progress < 0.7
        ? 1
        : progress < 0.93
          ? 2
          : progress < 1.15
            ? 3
            : progress < 1.5
              ? 4
              : 5
  return { result, age, progress, reach: reach(progress), frame }
}
