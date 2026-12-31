/** @file 跨作品弹幕练习。只传递实际影响轨迹的队伍合计值，不传成员、魔法和故事进度。 */
import { combineGraze, type Project } from '../engine/index.ts'
import type { Draft } from './project/draft.ts'
import { memberBonus } from './project/crew/cast.ts'

/** @brief 练习场的三个擦弹增量，顺序为范围、TP、减时。只在各成员合计后限制最终倍率。 */
export type TrainingBonus = readonly [reach: number, tp: number, time: number]

/** @brief 练习使用开场全队，未出场的成员不影响回放。 */
export function trainingBonus(d: Draft): TrainingBonus {
  const crew = d.crew
  if (!crew) return [0, 0, 0]
  const sum = combineGraze(...crew.members.slice(0, crew.count).map(memberBonus))
  const cap = (v: number) => Math.max(-1, Math.min(2, v))
  return [cap(sum.reach), cap(sum.tp), cap(sum.time)]
}
/** @brief 旧版分享路线没有队伍数值，按默认无加成复核。 */
export function readTrainingBonus(data: unknown): TrainingBonus {
  if (data === undefined) return [0, 0, 0]
  if (!Array.isArray(data) || data.length !== 3) throw new RangeError('record.bonus')
  for (const n of data) if (!Number.isFinite(n) || n < -1 || n > 2) throw new RangeError('record.bonus')
  return [data[0], data[1], data[2]]
}
/** @brief 校验原成绩专用的临时工程。练习只取总加成，替换英雄对象不影响接收方。 */
export function trainingSource(project: Project, [reach, tp, time]: TrainingBonus): Project {
  return {
    ...project,
    heroes: project.heroes.map((hero, i) => ({
      ...hero,
      grazeBonus: i === 0 ? { reach, tp, time } : undefined,
    })),
  }
}
