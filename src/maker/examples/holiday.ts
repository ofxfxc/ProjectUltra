/** @file 《影子放假那天》。同伴离队、机位、灯光和存档都由可编辑的普通剧本驱动。 */
import { fresh } from '../defaults.ts'
import { readDraft, type Draft, type Locale } from '../project/draft.ts'
import { holidayArt } from './holiday-art.ts'
import { holidaySignals } from './holiday-lines.ts'
import { nightShift } from './holiday-battle.ts'
import { roofs } from './holiday-map.ts'

export function dayOff(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  return readDraft({
    ...d,
    ...roofs(locale),
    ...nightShift(),
    art: holidayArt(locale),
    channelNames: holidaySignals(),
    multilingual: true,
  })
}
