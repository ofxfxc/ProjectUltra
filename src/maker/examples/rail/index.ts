/** @file 可用制作页直接拆改的三人短剧《多出来的一站》。 */
import type { ArtBinding } from '../../../author/index.ts'
import { fresh } from '../../defaults.ts'
import { newMember, newCrew } from '../../project/crew/model.ts'
import { readDraft, type Draft, type Locale } from '../../project/draft.ts'
import { names, words, notes } from './language.ts'
import { artwork } from './art.ts'
import { eight } from './eight.ts'
import { scenery } from './scenery.ts'

export function further(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  const slots: Record<string, ArtBinding> = {}
  const station = eight(locale, slots)
  const car = scenery('cabin', slots)
  car.save(650, 353)
  const crew = newCrew()
  crew.count = 3
  crew.members.push({ ...newMember(2), name: names.lumen })
  return readDraft({
    ...d,
    ...station,
    rooms: [{ id: 'room-cabin', ...car.page }],
    crew,
    art: artwork(locale, slots),
    lines: words,
    channelNames: notes(),
    multilingual: true,
  })
}
