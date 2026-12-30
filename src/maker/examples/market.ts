/** @file 《鲸灯夜市》。票根、脚步、同伴和纸鱼都能改变下一场戏。 */
import { fresh } from '../defaults.ts'
import { readDraft, type Draft, type Locale } from '../project/draft.ts'
import { marketArt } from './market-art.ts'
import { marketBattles } from './market-battle.ts'
import { legend } from './market-lines.ts'
import { piers } from './market-map.ts'

export function whalelight(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  return readDraft({
    ...d,
    ...piers(locale),
    ...marketBattles(locale),
    art: marketArt(locale),
    channelNames: legend(),
    multilingual: true,
  })
}
