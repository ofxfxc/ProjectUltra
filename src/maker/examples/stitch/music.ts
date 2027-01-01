/** @file 三首乐曲的分轨混音。背景切换只更新编配，保持当前步和音尾。 */
import { freshClimate, type Climate } from '../../project/climate.ts'
import { freshStem, type Mix } from '../../project/mix.ts'
const level = (level: number) => ({ ...freshStem(), level })
/** @brief 针线开工后加入铺底和答句。 */
export function atWork(): Climate[] {
  const shop = { ...freshClimate(), song: 'buttonhole' as const, fade: 820 }
  return [
    { ...shop, mix: { answer: level(42), air: level(54), pulse: level(48) } },
    { ...shop, when: 'B', mix: { pulse: level(68) } },
    { ...shop, when: 'E' },
  ]
}
/** @brief 升桥和战后分别切换楼上的声部和曲目。 */
export function upstairs(): Climate[] {
  const base = { ...freshClimate(), song: 'buttonhole' as const }
  return [
    { ...base, mix: { lead: level(0), pulse: level(83), answer: level(74) } },
    { ...base, when: 'D' },
    {
      ...base,
      song: 'firstlight',
      when: 'G',
      mix: { lead: level(43), answer: level(0), pulse: level(0) },
    },
  ]
}
/** @brief 天亮后，花瓣与清晨曲的答句同时进入。 */
export function skyline(): Climate[] {
  const base = { ...freshClimate(), song: 'firstlight' as const, fade: 1680 }
  return [
    { ...base, kind: 'fireflies', density: 24, wind: 13, mix: { answer: level(0), pulse: level(0) } },
    { ...base, when: 'P', kind: 'petals', wind: -31, density: 32, tint: '#ffbb79', wash: 5 },
  ]
}
/** @brief 主旋律属于卷先生，切分答句属于小裁。绷紧的线让打击乐加重。 */
export function tailoring(): Mix {
  const solo = (who: string) => ({
    ...freshStem(),
    tests: [{ fact: 'ready', op: 'eq', who, value: 1 } as const],
  })
  return {
    lead: solo('enemy-0'),
    answer: solo('enemy-1'),
    pulse: { ...freshStem(), rest: 69, tests: [{ fact: 'wireH', op: 'eq', value: 1 }] },
  }
}
