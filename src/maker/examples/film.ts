/** @file 原创三语短篇《散场以后》。没有依赖标题、关卡或角色身份的引擎特例。 */
import { fresh } from '../defaults.ts'
import { readDraft, type Locale, type Draft } from '../project/draft.ts'
import { movieBattles } from './film-battle.ts'
import { cinemaMap } from './film-map.ts'
import { filmArt } from './film-art.ts'

/** @brief 交给读者的副本会经过与外部剧本相同的导入检查。 */
export function oneMoreFrame(locale: Locale = 'zh-CN', id?: string): Draft {
  const d = fresh(locale)
  if (id) d.id = id
  return readDraft({ ...d, ...movieBattles(), ...cinemaMap(), art: filmArt(locale), multilingual: true })
}
