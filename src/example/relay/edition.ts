/** @file 从另一张地图开始的短篇入口。与主篇共用内容，不覆盖主篇的三个存档槽。 */
import type { Project } from '../../engine/index.ts'

/** @brief 仅重排入口与标题。结局之后仍能从码头继续原有故事。 */
export function nightEdition(source: Project): Project {
  const first = source.rooms.find((r) => r.id === 'relay')
  if (!first) throw Error('缺少中继站地图')
  const locales = Object.fromEntries(
    Object.entries(source.locales ?? {}).map(([locale, messages]) => [
      locale,
      {
        ...messages,
        'title.name': messages['relay.title'] ?? messages['title.name'],
        'title.subtitle': messages['relay.subtitle'] ?? messages['title.subtitle'],
      },
    ]),
  )
  return {
    ...source,
    id: 'ultra-nightline-1',
    rooms: [first, ...source.rooms.filter((r) => r !== first)],
    locales,
  }
}
