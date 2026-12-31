/** @file 可用制作页直接拆改的三人短剧《多出来的一站》。 */
import type { ArtBinding } from '../../../author/index.ts'
import { fresh } from '../../defaults.ts'
import { inspection } from './battle.ts'
import { readDraft, type Draft, type Locale } from '../../project/draft.ts'
import { words, notes } from './language.ts'
import { artwork } from './art.ts'
import { eight } from './eight.ts'
import { cabin } from './cabin.ts'
import { scenery } from './scenery.ts'

export function further(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  const slots: Record<string, ArtBinding> = {}
  const station = eight(locale, slots)
  const car = cabin(slots)
  const deck = scenery('terminus', slots)
  deck.save(656, 355)
  const art = artwork(locale, slots)
  return readDraft({
    ...d,
    ...station,
    rooms: [
      { id: 'room-cabin', ...car },
      { id: 'room-nine', ...deck.page },
    ],
    ...inspection(locale, art),
    art,
    lines: words,
    channelNames: notes(),
    multilingual: true,
  })
}
