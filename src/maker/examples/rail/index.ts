/** @file 可用制作页直接拆改的三人短剧《多出来的一站》。 */
import type { ArtBinding } from '../../../author/index.ts'
import { fresh } from '../../defaults.ts'
import { inspection } from './battle.ts'
import { readDraft, type Draft, type Locale } from '../../project/draft.ts'
import { words, notes } from './language.ts'
import { artwork } from './art.ts'
import { platformMusic, carriageMusic, arrivalMusic } from './climate.ts'
import { eight } from './eight.ts'
import { cabin } from './cabin.ts'
import { terminus } from './terminus.ts'

export function further(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  const slots: Record<string, ArtBinding> = {}
  const station = eight(locale, slots)
  const car = cabin(slots)
  const deck = terminus(locale, slots)
  const art = artwork(locale, slots)
  return readDraft({
    ...d,
    ...station,
    climate: platformMusic(),
    rooms: [
      { id: 'room-cabin', ...car, climate: carriageMusic() },
      { id: 'room-nine', ...deck, climate: arrivalMusic() },
    ],
    ...inspection(locale, art),
    art,
    lines: words,
    channelNames: notes(),
    multilingual: true,
  })
}
