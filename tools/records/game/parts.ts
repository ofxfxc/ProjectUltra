/** @file 只按独立游戏的文件位置和对照工程区分材料。字节差异与作品权属分开处理。 */

export const draftFile = 'src/draft.json'
export const draftPart = draftFile + '#/'

/** @brief 每一行都可以在文件系统或 JSON 指针下定位。避免把游戏中的对白、图片、作者姓名放进清单。 */
export function gameArea(path: string) {
  if (path.startsWith(draftPart)) {
    if (/^src\/draft\.json#\/art\/sources\/\d+$/.test(path)) return 'illustrations'
    if (path.startsWith(draftPart + 'waves/')) return 'patterns'
    if (path.startsWith(draftPart + 'lines/')) return 'translations'
    return 'components'
  }
  if (path === draftFile) return 'storyFile'
  if (path.startsWith('src/') && path.endsWith('.ts') && !path.endsWith('.d.ts')) return 'scripts'
  if (path.startsWith('plugins/') || path === 'plugins.json') return 'extensions'
  if (/^(?:CREDITS(?:\..+)?\.txt|LICENSE-ProjectUltra\.txt|vendor\/NOTICES\.txt)$/.test(path))
    return 'notices'
  if (path.startsWith('vendor/')) return 'vendor'
  if (path === 'index.html') return 'buildPage'
  return 'resources'
}

/** @brief 仅拆分已知的容器，每个子项以原本的索引定位。嵌套对象保留键顺序。 */
export function gameParts(data: Record<string, unknown>) {
  const parts = new Map<string, string>()
  function put(key: string, value: unknown) {
    if (parts.size >= 5000) throw Error('剧本分项过多')
    parts.set(draftPart + key, JSON.stringify(value))
  }
  function visit(key: string, value: unknown) {
    if (Array.isArray(value) && value.length) {
      value.forEach((v, i) => put(key + '/' + i, v))
    } else if (key === 'art' || key === 'lines' || key === 'crew' || key === 'supplies') {
      if (!value || typeof value !== 'object' || !Object.keys(value).length) put(key, value)
      else fields(value, key + '/')
    } else put(key, value)
  }
  function fields(object: object, prefix: string) {
    for (const [k, v] of Object.entries(object)) {
      if (!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(k)) throw Error('剧本分项名称异常')
      visit(prefix + k, v)
    }
  }
  fields(data, '')
  return parts
}
