/** @file 文件格式与浏览器无关。只对构建时打包的文件生成 ZIP，不读取任意压缩包。 */
import { zipSync, strToU8 } from 'fflate'
import { starterLines } from './defaults.ts'
import { readDraft, languages, type Draft, fields, type Field, type Locale } from './project/draft.ts'

/** @brief 在构建时固定的模板和库包，路径与作者输入无关。 */
export interface Kit {
  files: Record<string, string>
  script: string
  library: string
  tgz: string
  font: string
  version: string
}

const prefix = '<script type="application/json" id="ultra-pier">'
const suffix = '</script>'

/** @brief 使用纯 JSON 或取出已发布单页中的数据岛，绝不挂载导入的 HTML。 */
export function importFile(source: string) {
  const start = source.trimStart()
  if (start.startsWith('{')) return readDraft(JSON.parse(start))
  const at = start.indexOf(prefix)
  if (at < 0) throw Error('format')
  const end = start.indexOf(suffix, at + prefix.length)
  if (end < 0 || end - at > 160000) throw Error('size')
  return readDraft(JSON.parse(start.slice(at + prefix.length, end)))
}

/** @brief 空白词条可暂存但不发布，花括号留给 TypeScript 版的文字特效。 */
export function issue(d: Draft): { locale: Locale; key: Field; reason: 'empty' | 'braces' } | undefined {
  for (const locale of d.multilingual ? languages : [d.locale]) {
    for (const key of fields) {
      const value = d.lines[locale][key]
      if (!value.trim()) return { locale, key, reason: 'empty' }
      if (/[{}]/.test(value)) return { locale, key, reason: 'braces' }
    }
  }
}

/** @brief 单语发行时，未勾选的译文可能包含私稿，不能进入分发给玩家的页面。 */
function publicDraft(d: Draft) {
  const copy = readDraft(d)
  if (!copy.multilingual) {
    for (const tag of languages) if (tag !== d.locale) copy.lines[tag] = starterLines(tag)
  }
  return copy
}

/** @brief 永不拼接脚本代码。处理用户文本中的 HTML 结束标记和 replace 替换元字符。 */
export function gamePage(d: Draft, kit: Kit) {
  const data = publicDraft(d)
  if (issue(data)) throw Error('text')
  const raw = JSON.stringify(data).replaceAll('<', '\\u003c')
  const title = d.lines[d.locale].title
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
  return kit.files['src/page.html']
    .replace('<html lang="zh-CN">', () => '<html lang="' + d.locale + '">')
    .replace('ULTRA_FONT', () => kit.font)
    .replace('<!-- NOTICES -->', () => '<!--\n' + kit.files['vendor/NOTICES.txt'] + '\n-->')
    .replace('<!-- SCRIPT -->', () => prefix + raw + suffix + '<script>' + kit.script + suffix)
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + title + '</title>')
}

function bytes(encoded: string) {
  return Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0))
}

/** @brief 独立工程包含所选语言的剧本、实际引擎、离线字库、预制 HTML 和构建脚本。 */
export function gameArchive(d: Draft, kit: Kit) {
  const files: Record<string, Uint8Array> = {}
  for (const [name, source] of Object.entries(kit.files)) files[name] = strToU8(source)
  files['vendor/' + kit.library] = bytes(kit.tgz)
  files['vendor/pixel.woff2'] = bytes(kit.font)
  files['src/draft.json'] = strToU8(JSON.stringify(publicDraft(d), null, 2) + '\n')
  files['index.html'] = strToU8(gamePage(d, kit))
  return zipSync(files, { level: 3 })
}
