/** @file 月台、尾厢和窗台按开关重配乐器。切换同曲编配时继续播放当前小节。 */
import { freshClimate, type Climate } from '../../project/climate.ts'
import { freshStem, type Mix } from '../../project/mix.ts'

/** @brief 车还没开时压低笛声和打击乐。选择等人后，扣轨声会随跑动进入。 */
export function platformMusic(): Climate[] {
  const song = 'duskwing'
  return [
    {
      ...freshClimate(),
      song,
      mix: {
        lead: { ...freshStem(), level: 36 },
        answer: { ...freshStem(), level: 12 },
        pulse: { ...freshStem(), level: 0 },
      },
    },
    {
      ...freshClimate(),
      song,
      when: 'B',
      mix: {
        lead: { ...freshStem(), level: 68 },
        pulse: { ...freshStem(), level: 66 },
      },
    },
    { ...freshClimate(), song, when: 'G' },
  ]
}
/** @brief 进站前就可以听到窗台的声音。点灯后再引入四只鸟的答句。 */
export function arrivalMusic(): Climate[] {
  return [
    {
      ...freshClimate(),
      song: 'homebound',
      fade: 1500,
      mix: {
        answer: { ...freshStem(), level: 0 },
        pulse: { ...freshStem(), level: 23 },
      },
    },
    { ...freshClimate(), song: 'homebound', when: 'P' },
  ]
}
/** @brief 战后留在尾厢的调查时间与进站使用同一个主题。 */
export function carriageMusic(): Climate[] {
  return [
    { ...freshClimate(), song: 'duskwing' },
    { ...arrivalMusic()[0], when: 'H' },
  ]
}
/** @brief 检票员无法出手时，对应旋律休止。低音、鼓和长音继续演奏。 */
export function inspectorMusic(): Mix {
  const part = (who: string) => ({
    ...freshStem(),
    tests: [{ fact: 'ready', op: 'eq', who, value: 1 } as const],
  })
  return {
    lead: part('enemy-0'),
    answer: part('enemy-1'),
    pulse: { ...freshStem(), rest: 76, tests: [{ fact: 'readyCount', op: 'eq', value: 2 }] },
  }
}
