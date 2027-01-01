/** @file 文件格式与浏览器无关。只对构建时打包的文件生成 ZIP，不读取任意压缩包。 */
import { credits } from './publish/credits.ts'
import { inventory } from './publish/contents.ts'
import { sourceFiles } from './publish/source.ts'
import { zipSync, strToU8 } from 'fflate'
import { artLimits, artBytes } from '../author/index.ts'
import { pluginTag, type PluginSource } from '../player/plugin-pack.ts'
import { invalidLiteral, blankLiteral } from './variables.ts'
import { validSpeechMarkup } from '../engine/index.ts'
import { supplyPhrases } from './project/supplies/cast.ts'
import { crewPhrases, playingCrew } from './project/crew/publish.ts'
import { actPhrases } from './project/act-set.ts'
import { members, foeFields, castRules, verse } from './project/members.ts'
import { districts, maxRooms, scenery } from './project/atlas.ts'
import { cuesLimit } from '../chart/model.ts'
import { maxWaves } from './project/limits.ts'
import { projectiles, hasPicture } from '../chart/image.ts'
import { backdropRefs } from './project/backdrop.ts'
import { reelSprites } from './project/reel.ts'
import { phrases, maxSpeech, speechBytes } from './project/speech.ts'
import { ruleLines } from './project/tactics.ts'
import { starterLines } from './defaults.ts'
import { readDraft, languages, type Draft, fields, type Field, type Locale } from './project/draft.ts'

/** @brief 在构建时固定的模板和库包，路径与作者输入无关。 */
export interface Kit {
  /** @brief 只供内部包使用，旧版不提供模板时照常生成 CSV 和 JSON。 */
  reviewer?: string
  files: Record<string, string>
  script: string
  library: string
  tgz: string
  font: string
  version: string
}

const prefix = '<script type="application/json" id="ultra-pier">'
const suffix = '</script>'
// 字符上限要计入每个 '<' 编码后的六个 ASCII 字符。长度只约束 JSON 数据岛。
const scriptLimit = 256 * 1024
const extraLimit = 96 * 1024
const libraryLimit = 3 * 1024 * 1024

// 只按校验后能保留的内容增加导入额度。隐藏的冗余字段不能借时间轴突破旧剧本的限制。
// 每轨 2 KiB 包括长达 80 字的动画标签和 36 字的标题，均按 HTML 转义后的最大长度计算。
const chartsLimit = (2048 * cuesLimit + 6144) * maxWaves
function chartSpace(d: Draft) {
  const charts = d.waves.flatMap((w) => (w.chart ? [w.chart] : []))
  if (!charts.length) return 0
  const bytes = strToU8(JSON.stringify(charts).replaceAll('<', '\\u003c')).length
  if (bytes > chartsLimit) throw Error('size')
  return bytes
}

function castSpace(d: Draft) {
  const overlays = d.tactics?.rules.flatMap((r) => (r.look ? [r.look] : []))
  if (
    !d.crew &&
    !d.supplies &&
    !d.lineups &&
    !members(d).some(({ role }) => role.actSet || role.tactics?.rules.some((r) => r.look))
  )
    return d.foes?.length ? extraLimit : 0
  const bytes = strToU8(
    JSON.stringify({
      crew: d.crew,
      supplies: d.supplies,
      lineups: d.lineups,
      foes: d.foes,
      actSet: d.actSet,
      overlays: overlays?.length ? overlays : undefined,
    }).replaceAll('<', '\\u003c'),
  ).length
  if (bytes > libraryLimit) throw Error('size')
  return bytes
}

// 文本按 UTF-16 计数，换算 UTF-8 最多三倍。图集、对话、阵容和弹幕本身按字节限制。
const extras = chartsLimit + libraryLimit + maxSpeech.bytes + artLimits.bytes
const rawLimit = scriptLimit * maxRooms * 3 + extras
const headerLimit = 2 * 1024 * 1024

/** @brief 每次最多读 128 KiB。先找剧本区，不读取其后的大插件和代码。返回值交给 importFile 校验。 */
export async function readSource(file: Blob, current = () => true) {
  const block = 128 * 1024
  const cap = headerLimit + rawLimit
  const decoder = new TextDecoder()
  let html: boolean | undefined,
    found = false,
    tail = ''
  const parts: string[] = []
  for (let i = 0; i < file.size; i += block) {
    if (!current()) return ''
    if (i >= cap || (html && !found && i >= headerLimit)) throw Error('size')
    const end = Math.min(file.size, i + block, cap)
    const text = decoder.decode(await file.slice(i, end).arrayBuffer(), { stream: end < file.size })
    if (!current()) return ''
    if (html === undefined) {
      const start = text.trimStart()
      if (start) {
        html = !start.startsWith('{')
        if (!html && file.size > rawLimit) throw Error('size')
      }
    }
    if (!html) {
      parts.push(text)
      continue
    }
    // 两个标记都可能跨块出现。只保留足够长的前一块尾部用于查找。
    const sample = tail + text
    let pos = 0
    if (!found) {
      const start = sample.indexOf(prefix)
      if (start !== -1) {
        found = true
        pos = start + prefix.length
      }
    }
    if (found) {
      const stop = sample.indexOf(suffix, pos)
      if (stop !== -1) {
        parts.push(text.slice(0, stop + suffix.length - tail.length))
        return parts.join('')
      }
    }
    tail = sample.slice(1 - (found ? suffix : prefix).length)
    parts.push(text)
  }
  return parts.join('')
}

/** @brief 使用纯 JSON 或取出已发布单页中的数据岛，绝不挂载导入的 HTML。 */
export function importFile(source: string) {
  const start = source.trimStart()
  if (start.startsWith('{')) return readDraft(JSON.parse(start))
  const at = start.indexOf(prefix)
  if (at < 0) throw Error('format')
  const end = start.indexOf(suffix, at + prefix.length)
  const size = end - at - prefix.length
  if (end < 0 || size > scriptLimit * maxRooms + extras) throw Error('size')
  const copy = readDraft(JSON.parse(start.slice(at + prefix.length, end)))
  const limit =
    scriptLimit * (1 + (copy.rooms?.length ?? 0)) +
    castSpace(copy) +
    chartSpace(copy) +
    speechBytes(scenery(copy))
  if (size > limit && (!copy.art || size > limit + artBytes(copy.art))) throw Error('size')
  return copy
}

/** @brief 空白词条可暂存但不发布，普通字段仅允许有缺省文字的变量。 */
export function issue(d: Draft):
  | {
      locale: Locale
      foe?: string
      battle?: string
      actIndex?: number
      supply?: string
      key:
        | Field
        | 'actBook.action'
        | 'actBook.status'
        | 'goods.name'
        | 'goods.hint'
        | 'goods.greeting'
        | 'goods.offer'
        | 'goods.line'
        | 'crew.memberName'
        | 'crew.spellName'
        | 'crew.spellHint'
        | 'crew.statusName'
        | 'actBook.hint'
        | 'actBook.lockedHint'
        | 'actBook.message'
        | 'piece.text'
        | 'piece.label'
        | 'room.place'
      room?: string
      piece?: number
      line?: number
      answer?: number
      track?: number
      cue?: { wave: number; id: string }
      reason: 'empty' | 'braces' | 'reel.missing' | 'chart.missing'
    }
  | undefined {
  for (const pic of projectiles(d.waves)) {
    if (!hasPicture(d.art, pic))
      return {
        locale: d.locale,
        key: 'rain',
        cue: { wave: pic.wave, id: pic.id },
        reason: 'chart.missing',
      }
  }
  for (const locale of d.multilingual ? languages : [d.locale]) {
    if (d.supplies)
      for (const { id, words, required, field } of supplyPhrases(d.supplies)) {
        const v = words[locale]
        const bad = field === 'greeting' || field === 'line' ? !validSpeechMarkup(v) : invalidLiteral(v)
        const reason = required && blankLiteral(v) ? 'empty' : bad ? 'braces' : undefined
        if (reason) return { locale, key: `goods.${field}`, supply: id, reason }
      }
    if (d.crew)
      for (const { key, id, words, needed } of crewPhrases(playingCrew(d.crew))) {
        const value = words[locale]
        const reason =
          needed && blankLiteral(value) ? 'empty' : invalidLiteral(value) ? 'braces' : undefined
        if (reason) return { locale, key, actIndex: id - 1, reason }
      }
    for (const group of d.lineups ?? [])
      if (invalidLiteral(group.flavor?.[locale] ?? ''))
        return { locale, battle: group.id, key: 'flavor', reason: 'braces' }
    for (const { role, key: foe } of members(d)) {
      if (!role.actSet) continue
      for (const { words, needed, key, index } of actPhrases(role.actSet)) {
        const v = words[locale]
        const reason = needed && blankLiteral(v) ? 'empty' : invalidLiteral(v) ? 'braces' : undefined
        if (reason) return { locale, foe, key, actIndex: index, reason }
      }
    }
    for (const key of fields) {
      if (key === 'friend' && d.crew?.count === 1) continue
      if (d.actSet && (key === 'dance' || key === 'sing')) continue
      const value = d.lines[locale][key]
      if (blankLiteral(value)) return { locale, key, reason: 'empty' }
      if (invalidLiteral(value)) return { locale, key, reason: 'braces' }
    }
    for (const [room, page] of districts(d)) {
      const info = page === d ? {} : { room }
      if (invalidLiteral(page.place?.[locale] ?? ''))
        return { locale, key: 'room.place', reason: 'braces', ...info }
      if (page.pieces?.some((p) => invalidLiteral(p.text[locale])))
        return { locale, key: 'piece.text', reason: 'braces', ...info }
      if (page.pieces?.some((p) => invalidLiteral(p.label?.[locale] ?? '')))
        return { locale, key: 'piece.label', reason: 'braces', ...info }
      for (const { piece, line, track, source, clip } of reelSprites(page.pieces ?? [], true)) {
        const asset = d.art?.sources.find((s) => s.id === source)?.asset
        if (!asset || !Object.hasOwn(asset.clips, clip))
          return { locale, key: 'piece.text', piece, line, track, reason: 'reel.missing', ...info }
      }
      for (const [piece, p] of (page.pieces ?? []).entries()) {
        if (p.act !== 'talk' || !p.speech) continue
        for (const part of phrases(p.speech)) {
          const value = part.phrase[locale]
          const reason =
            part.needed && blankLiteral(value) ? 'empty' : invalidLiteral(value) ? 'braces' : undefined
          if (reason)
            return {
              locale,
              key: 'piece.text',
              reason,
              piece,
              line: part.index,
              ...('track' in part ? { track: part.track } : {}),
              ...('answer' in part ? { answer: part.answer } : {}),
              ...info,
            }
        }
      }
    }
    for (const foe of d.foes ?? []) {
      for (const key of foeFields) {
        if (foe.actSet && (key === 'dance' || key === 'sing')) continue
        const value = foe.lines[locale][key]
        if (blankLiteral(value)) return { locale, key, foe: foe.id, reason: 'empty' }
        if (invalidLiteral(value)) return { locale, key, foe: foe.id, reason: 'braces' }
      }
      if (
        foe.tactics?.rules.some((r) => ruleLines.some((key) => invalidLiteral(r[key]?.[locale] ?? '')))
      )
        return { locale, key: 'taunt', foe: foe.id, reason: 'braces' }
    }
    if (d.tactics?.rules.some((r) => ruleLines.some((key) => invalidLiteral(r[key]?.[locale] ?? ''))))
      return { locale, key: 'taunt', reason: 'braces' }
  }
}

/** @brief 单语发行时，未勾选的译文可能包含私稿，不能进入分发给玩家的页面。 */
export function publicDraft(d: Draft) {
  const copy = readDraft(d)
  if (copy.opening?.paused) delete copy.opening
  const released = new Set<string>(copy.multilingual ? languages : [copy.locale])
  for (const wave of copy.waves)
    if (wave.names) {
      for (const tag of Object.keys(wave.names)) if (!released.has(tag)) delete wave.names[tag]
      if (!Object.keys(wave.names).length) delete wave.names
    }
  // 暂停中的柜台可能含尚未发表的对白和店景。先移除，再统计实际引用的图集。
  for (const shop of copy.supplies?.shops ?? []) if (shop.front?.paused) delete shop.front
  if (copy.crew) {
    copy.crew = playingCrew(copy.crew)
    if (copy.crew.count === 1)
      for (const tag of languages) copy.lines[tag].friend = starterLines(tag).friend
  }
  for (const p of scenery(copy)) if (p.act !== 'talk') delete p.speech
  // 未分配的草图只保留在编辑稿里。
  if (copy.art) {
    const used = new Set(Object.values(copy.art.bindings).map((row) => row.source))
    for (const { source } of reelSprites(scenery(copy), true)) used.add(source)
    for (const { source } of projectiles(copy.waves)) used.add(source)
    for (const { source } of backdropRefs(copy)) used.add(source)
    copy.art.sources = copy.art.sources.filter((row) => used.has(row.id))
    if (!copy.art.sources.length) delete copy.art
  }
  for (const { role } of members(copy))
    if (role.actSet) {
      // 收起的基础编辑区保留在草稿里，发行页只带正在编辑的行动。
      for (const tag of languages) {
        const fallback = starterLines(tag)
        role.lines[tag].dance = fallback.dance
        role.lines[tag].sing = fallback.sing
      }
    }
  if (!copy.multilingual) {
    for (const tag of languages) {
      if (tag === d.locale) continue
      copy.lines[tag] = starterLines(tag)
      if (copy.opening?.subtitle) copy.opening.subtitle[tag] = ''
      if (copy.supplies) for (const part of supplyPhrases(copy.supplies)) part.words[tag] = ''
      if (copy.crew) for (const part of crewPhrases(copy.crew)) part.words[tag] = ''
      for (const name of Object.values(copy.channelNames ?? {})) name[tag] = ''
      for (const group of copy.lineups ?? []) {
        if (group.name) group.name[tag] = ''
        if (group.flavor) group.flavor[tag] = ''
      }
      for (const [, page] of districts(copy)) if (page.place) page.place[tag] = ''
      for (const piece of scenery(copy)) {
        piece.text[tag] = ''
        if (piece.label) piece.label[tag] = ''
        if (piece.speech) for (const { phrase } of phrases(piece.speech)) phrase[tag] = ''
      }
      for (const foe of copy.foes ?? []) foe.lines[tag] = verse(copy.lines[tag])
      for (const { role } of members(copy))
        if (role.actSet) for (const part of actPhrases(role.actSet)) part.words[tag] = ''
      for (const rule of castRules(copy))
        for (const key of ruleLines) {
          const lines = rule[key]
          if (lines) lines[tag] = ''
        }
    }
  }
  return copy
}

/** @brief 剧本和作者明确选择的模块分别序列化，数据不会成为脚本源码。 */
export function preparePage(d: Draft, kit: Kit, plugins: readonly PluginSource[] = []) {
  const data = publicDraft(d)
  if (issue(data)) throw Error('text')
  castSpace(data)
  chartSpace(data)
  const raw = JSON.stringify(data).replaceAll('<', '\\u003c')
  const rows = inventory(data, kit, plugins)
  const acknowledgements = credits(data, rows)
  const alternatives = data.multilingual
    ? languages
        .filter((tag) => tag !== data.locale)
        .map((tag) => [tag, credits(data, rows, tag)] as const)
    : []
  const escaped = (text: string) =>
    text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const title = escaped(data.lines[data.locale].title)
  const html = kit.files['src/page.html']
    .replace('<html lang="zh-CN">', () => '<html lang="' + d.locale + '">')
    .replace('ULTRA_FONT', () => kit.font)
    .replace('<!-- NOTICES -->', () => escaped(kit.files['vendor/NOTICES.txt'] ?? ''))
    .replace(
      '<!-- SCRIPT -->',
      () => prefix + raw + suffix + pluginTag(plugins) + '<script>' + kit.script + suffix,
    )
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + title + '</title>')
    .replace('<!-- CREDITS -->', () => escaped(acknowledgements))
    .replace('<!-- TRANSLATED -->', () =>
      alternatives
        .map(([tag, text]) => '<pre lang="' + tag + '" hidden>' + escaped(text) + '</pre>')
        .join(''),
    )
  return { data, html, rows, acknowledgements, alternatives }
}

/** @brief 独立网页与发行 ZIP 使用同一套内容筛选和脚本处理。 */
export function gamePage(d: Draft, kit: Kit, plugins: readonly PluginSource[] = []) {
  return preparePage(d, kit, plugins).html
}

function bytes(encoded: string) {
  return Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0))
}

/** @brief 通常保留便于审查的缩进。带大量逐帧标记时，避免缩进使自身导出的文件超过回读窗口。 */
export function draftText(d: Draft): string {
  const pretty = JSON.stringify(d, null, 2) + '\n'
  return strToU8(pretty).length > 4 * 1024 * 1024 ? JSON.stringify(d) + '\n' : pretty
}

/** @brief 独立工程包含所选语言的剧本、实际引擎、离线字库、预制 HTML 和构建脚本。 */
export function gameArchive(d: Draft, kit: Kit, plugins: readonly PluginSource[] = []) {
  const { data, html, acknowledgements, alternatives } = preparePage(d, kit, plugins)
  const files = sourceFiles(data, kit, acknowledgements)
  for (const [tag, text] of alternatives) files['CREDITS.' + tag + '.txt'] = strToU8(text)
  files['vendor/' + kit.library] = bytes(kit.tgz)
  files['vendor/pixel.woff2'] = bytes(kit.font)
  files['src/draft.json'] = strToU8(draftText(data))
  files['index.html'] = strToU8(html)
  if (plugins.length) {
    // 用户文件名只能出现在来源清单中。分发路径由构建器生成，不受平台保留字、重名或路径分隔符影响。
    const names = plugins.map(({ code }, n) => {
      const file = String(n + 1).padStart(3, '0') + '.mjs'
      files['plugins/' + file] = strToU8(code)
      return file
    })
    files['plugins.json'] = strToU8(JSON.stringify(names, null, 2) + '\n')
    files['plugins/README.txt'] = strToU8(
      plugins.map(({ name }, i) => names[i] + '    ' + name).join('\n') + '\n',
    )
  }
  // ZIP 用本地日历字段。相同稿件与工具链在不同时区或时刻导出应得到同一份字节。
  return zipSync(files, { level: 3, mtime: new Date(2000, 0, 1) })
}
