/** @file 用公开的时间轴 API 编写样例曲目。返回值只保留普通数据，可无损交回画布编辑。 */
import {
  createChart,
  newCue,
  type Fire,
  type Frame,
  type Heart,
  type Mark,
  type Picture,
  type Source,
} from '../../chart/index.ts'
import type { Score, Locale } from '../project/draft.ts'
import type { Translation } from '../project/schema.ts'
export const listen = (from: string, on: Source['on'], limit = 1, age = 0, consume = false): Source => ({
  from,
  on,
  limit,
  consume,
  age,
})

/** @brief 坐标相对框内百分比。只用来准备数据，每个出手者的时钟和命中记录由运行时分开持有。 */
export function scoreBook<Light extends string>(name: string, picture: (light: Light) => Picture) {
  return function score(locale: Locale, duration: number, mode: Score['mode'] = 'free', damage = 3) {
    const chart = createChart(duration)
    chart.credit = name + ' · ProjectUltra / MIT'
    chart.grid = false
    const { cues } = chart
    const track: Score = {
      mode,
      damage,
      beat: 470,
      speed: 123,
      tilt: 0,
      columns: Array(8).fill('........'),
      chart,
    }
    const fire = (
      id: string,
      title: Translation,
      at: number,
      light: Light | undefined,
      params: Partial<Fire> = {},
    ) => {
      const image = light ? picture(light) : undefined
      cues.push({
        ...newCue('fire', cues, at),
        count: 1,
        repeat: 1,
        spread: 0,
        size: 16,
        warning: 0,
        ...(image && { image }),
        ...params,
        id,
        title: title[locale],
      })
      return id
    }
    const frame = (id: string, title: Translation, at: number, params: Partial<Frame>) => {
      cues.push({ ...newCue('frame', cues, at), ...params, id, title: title[locale] })
    }
    const heart = (
      id: string,
      title: Translation,
      at: number,
      mode: Heart['mode'],
      params: Partial<Heart> = {},
    ) => {
      cues.push({ ...newCue('heart', cues, at), mode, ...params, id, title: title[locale] })
    }
    const mark = (
      id: string,
      title: Translation,
      at: number,
      sound: Mark['sound'],
      params: Partial<Mark> = {},
    ) => {
      cues.push({ ...newCue('mark', cues, at), sound, ...params, id, title: title[locale] })
    }
    return { track, fire, frame, heart, mark }
  }
}
