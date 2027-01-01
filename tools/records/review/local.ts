/** @file 在本机对照用户选中的工程。只读取目录中列明的相对路径，不执行脚本，也不把文件保存在证据表内。 */
import { draftFile, draftPart, gameParts } from '../game/parts.ts'
import { type Catalogue, type Item, record, line } from './catalogue.ts'
import { fingerprint } from './dom.ts'

export const outcomes = ['localOk', 'localChanged', 'localMissing', 'localError'] as const
export type Outcome = (typeof outcomes)[number]
export interface Checked {
  state: Outcome
  /** @brief 只有与清单相符的内容才提供预览。保留图集原始编码，换项时按需解码。 */
  preview?: {
    name?: string
    titles?: Record<string, string | undefined>
    credit?: string
    pixels?: string
  }
}
export type Verification = Map<string, Checked>
export interface Selected {
  path: string
  data: Blob
}
const fileCap = 64 * 1024 * 1024
/** @brief 浏览器给每个文件附带所选根目录名。只去掉第一个路径分量，绝不按同名或后缀推断。 */
export function relativeFiles(files: FileList): Selected[] {
  if (!files.length || files.length > 20000) throw Error('wrongFolder')
  let root: string | undefined
  return Array.from(files, (file) => {
    const [top, ...rest] = file.webkitRelativePath.split('/')
    root ??= top
    if (
      !top ||
      top !== root ||
      !rest.length ||
      rest.some((x) => !x || x === '.' || x === '..' || x.includes('\\'))
    )
      throw Error('wrongFolder')
    return { path: rest.join('/'), data: file }
  })
}

function label(value: unknown, max = 96) {
  try {
    return line(value, max, true)
  } catch {
    return
  }
}
function words(value: unknown) {
  if (!value || typeof value !== 'object') return label(value)
  const v = value as Record<string, unknown>
  return label(v['zh-CN']) ?? label(v.en) ?? label(v.ja)
}
/** @brief 只选择作者填写的名称、署名和 QOI 载荷。由界面用纯文本和 Canvas 呈现。 */
function example(path: string, part: string): Checked['preview'] {
  const v = JSON.parse(part)
  if (!v || Array.isArray(v) || typeof v !== 'object') return
  const asset = path.startsWith(draftPart + 'art/sources/') ? v.asset : undefined
  const pixels =
    asset?.format === 'ultra.sprite/1' &&
    typeof asset.pixels === 'string' &&
    asset.pixels.length <= 1536 * 1024
      ? asset.pixels
      : undefined
  const name = words(v.name) ?? words(v.names) ?? words(v.place) ?? words(v.title) ?? label(v.id)
  const source = v.name ?? v.names ?? v.place ?? v.title
  const titles =
    source && typeof source === 'object'
      ? { en: label(source.en), ja: label(source.ja), 'zh-CN': label(source['zh-CN']) }
      : undefined
  const author = asset?.credit ?? v.chart?.credit
  const credit = typeof author === 'string' ? label(author.replace(/[\r\n]+/g, ' '), 1024) : undefined
  if (name || credit || pixels) return { name, credit, pixels, ...(titles && { titles }) }
}

export function localTitle(row: Checked | undefined, lang: string) {
  return row?.preview?.titles?.[lang] ?? row?.preview?.name
}

/** @brief 先比较字节数。大文件、读取失败或无法计算摘要与缺失文件分别处理。 */
async function check(data: Blob | undefined, item: Item): Promise<Checked> {
  if (!data) return { state: 'localMissing' }
  if (data.size !== item.bytes) return { state: 'localChanged' }
  if (data.size > fileCap) return { state: 'localError' }
  try {
    return { state: (await fingerprint(data, true)) === item.sha256 ? 'localOk' : 'localChanged' }
  } catch {
    return { state: 'localError' }
  }
}
async function sections(data: Blob) {
  if (data.size && data.size <= fileCap) {
    try {
      const d = record(
        JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await data.arrayBuffer())),
      )
      if (d.format === 'ultra.pier/1') return gameParts(d)
    } catch {
      // 原文件的字节比对结果仍可使用。分项逐条呈现无法读取。
    }
  }
}

/** @brief 一次解析一份剧本。只选剧本时，未参与的文件保持未检查状态。 */
export async function verifyLocal(
  c: Catalogue,
  selection: readonly Selected[],
  draftOnly = false,
  progress?: (current: number, total: number) => void,
) {
  if (draftOnly && c.scope !== 'game') throw Error('wrongFolder')
  const section = (key: string) => c.scope === 'game' && key.startsWith(draftPart)
  const rows = draftOnly ? c.files.filter((f) => f.path === draftFile || section(f.path)) : c.files
  const sources = new Set(rows.filter((f) => !section(f.path)).map((f) => f.path))
  const parts = new Map<string, Blob>()
  let bytes = 0
  for (const f of selection) {
    if (!sources.has(f.path)) continue
    if (parts.has(f.path)) throw Error('wrongFolder')
    if ((bytes += f.data.size) > 512 * 1024 * 1024) throw Error('largeFolder')
    parts.set(f.path, f.data)
  }
  if (!parts.size) throw Error('wrongFolder')
  const draft = c.scope === 'game' ? parts.get(draftFile) : undefined
  const groups = draft ? await sections(draft) : undefined
  const result: Verification = new Map()
  for (const item of rows) {
    const key = item.path
    if (section(key)) {
      const source = groups?.get(key)
      if (!groups && draft) result.set(key, { state: 'localError' })
      else {
        const row = await check(source !== undefined ? new Blob([source]) : undefined, item)
        if (row.state === 'localOk' && source !== undefined) row.preview = example(key, source)
        result.set(key, row)
      }
    } else result.set(key, await check(parts.get(key), item))
    if (progress && (result.size % 24 === 0 || result.size === rows.length))
      progress(result.size, rows.length)
  }
  return result
}
