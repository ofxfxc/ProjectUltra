/** @file 《少了一寸的影子》。商店、地图和战斗只通过标准创作器数据交换结果。 */
import { fresh } from '../../defaults.ts'
import { readDraft, type Draft, type Locale } from '../../project/draft.ts'
import { art, type Slots } from './art.ts'
import { shop } from './workroom.ts'
import { mill } from './mill.ts'
import { roof } from './roof.ts'
import { words, legend, t } from './words.ts'
import { notions } from './stock.ts'
import { atWork, upstairs, skyline } from './music.ts'
import { fittingRoom } from './battle.ts'

/** @brief 生成独立的三语草稿。只在发行示例时传固定的存档编号。 */
export function stitch(locale: Locale = 'zh-CN', id?: string): Draft {
  const slots: Slots = {}
  const first = shop(locale, slots),
    second = mill(locale, slots),
    last = roof(locale, slots)
  const book = art(locale, slots)
  return readDraft({
    ...fresh(locale),
    ...(id && { id }),
    ...first,
    climate: atWork(),
    rooms: [
      { id: 'room-mill', ...second, climate: upstairs() },
      { id: 'room-roof', ...last, climate: skyline() },
    ],
    ...fittingRoom(locale, book),
    art: book,
    lines: words,
    channelNames: legend(),
    supplies: notions(),
    opening: {
      slots: 3,
      side: 'left',
      accent: '#ffd288',
      subtitle: t(
        '影子也想晒晒太阳。',
        'Even a shadow needs a little sun.',
        '影だって、日なたに出たい。',
      ),
      art: { source: 'cover', clip: 'idle', fit: 'cover' },
    },
    imprint: { slug: 'a-stitch-short', version: '1.2.0', byline: 'ProjectUltra contributors' },
    multilingual: true,
  })
}
