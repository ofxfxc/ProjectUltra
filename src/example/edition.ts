/** @file 单页短篇各有独立的开场、标题与存档标识，可以保留同一世界的其余房间。 */
import type { Project } from '../engine/index.ts'

/** @brief 只替换入口，不向原项目的词典和房间列表写入。 */
export function edition(source: Project, id: string, map: string, localeKey: string): Project {
  const first = source.rooms.find((r) => r.id === map)
  if (!first) throw Error('缺少入口地图 ' + map)
  const locales = Object.fromEntries(
    Object.entries(source.locales ?? {}).map(([locale, messages]) => [
      locale,
      {
        ...messages,
        'title.name': messages[localeKey + '.title'] ?? messages['title.name'],
        'title.subtitle': messages[localeKey + '.subtitle'] ?? messages['title.subtitle'],
      },
    ]),
  )
  return { ...source, id, rooms: [first, ...source.rooms.filter((r) => r !== first)], locales }
}
