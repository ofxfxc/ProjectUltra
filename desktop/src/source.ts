/** @file 从一份玩家 HTML 或三文件网页包中提取发布内容。只读结构和摘要，不执行玩家脚本。 */
import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { parse, type DefaultTreeAdapterMap } from 'parse5'
import { unzipSync } from 'fflate'
import { gunzipSync } from 'node:zlib'

export const limit = 64 * 1024 * 1024
const sizes = new Map([
  ['index.html', limit],
  ['NOTICES.txt', 2 * 1024 * 1024],
  ['CREDITS.txt', 2 * 1024 * 1024],
])
const text = (data: Uint8Array) => new TextDecoder('utf8', { fatal: true }).decode(data)
export const digest = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex')

/** @brief 确认只有公开网页、署名和许可。读取压缩目录时检查文件数、解压大小、重名和路径。 */
export function publicFiles(bytes: Uint8Array) {
  if (!bytes.length || bytes.length > limit) throw Error('网页包大小必须在 64 MiB 内')
  const seen = new Map<string, number>()
  const files = unzipSync(bytes, {
    filter: (entry) => {
      const max = sizes.get(entry.name)
      if (
        !max ||
        seen.has(entry.name) ||
        entry.originalSize > max ||
        !entry.originalSize ||
        !entry.size ||
        entry.size > bytes.byteLength ||
        ![0, 8].includes(entry.attrs >>> 28) ||
        !!(entry.attrs & 0x10) ||
        ![0, 8].includes(entry.compression)
      )
        throw Error('请选择三文件网页包，请勿打包内部核对材料、源码或其他目录')
      seen.set(entry.name, entry.originalSize)
      return true
    },
  })
  const out = new Map<string, Uint8Array>()
  for (const [name, max] of sizes) {
    const raw = files[name]
    if (!raw?.byteLength || raw.byteLength > max || seen.get(name) !== raw.byteLength)
      throw Error('网页包缺少有效的 ' + name)
    if (name !== 'index.html') text(raw)
    out.set(name, raw)
  }
  return out
}

type Node = DefaultTreeAdapterMap['node']
function contents(node: Node): string {
  if ('value' in node) return node.value
  if ('childNodes' in node) return node.childNodes.map(contents).join('')
  return ''
}
/** @brief 识别起步工程的 data-pack 加载器。它运行时会创建第二段内联代码，须同时计算正文的摘要。 */
function unpack(js: string, remaining: number) {
  const code = js.trimEnd()
  const prefix = code.lastIndexOf(')("')
  const input = code.slice(prefix + 3, -2)
  if (remaining < 1 || prefix < 1 || !code.endsWith('")') || !input.startsWith('H4sI'))
    throw Error('无法识别压缩的玩家代码，请重新导出')
  try {
    const zip = Buffer.from(input, 'base64')
    if (zip.toString('base64') !== input) throw Error()
    const result = gunzipSync(zip, { maxOutputLength: remaining })
    if (!result.length) throw Error()
    return { js: text(result), bytes: result.length }
  } catch {
    throw Error('压缩的玩家代码损坏或解压后超过 64 MiB')
  }
}
const scriptHash = (s: string) => createHash('sha256').update(s).digest('base64')
/** @brief 只授权 HTML 内原有的可执行脚本。用浏览器相同的换行归一化规则生成 CSP 哈希。 */
export function inspect(data: Uint8Array) {
  if (!data.length || data.length > limit) throw Error('单页大小必须在 64 MiB 内')
  const tree = parse(text(data))
  let title = '',
    main = 0,
    canvas = false,
    remaining = limit
  const scripts = new Set<string>()
  const queue: Node[] = [tree]
  while (queue.length) {
    const node = queue.pop()!
    if ('childNodes' in node)
      for (let i = node.childNodes.length - 1; i >= 0; i--) queue.push(node.childNodes[i])
    if (!('tagName' in node)) continue
    const attribute = (name: string) => node.attrs.find((a) => a.name === name)?.value
    switch (node.tagName) {
      case 'title':
        if (!title) title = contents(node).trim()
        break
      case 'main':
        main++
        break
      case 'canvas':
        canvas = true
        break
      case 'iframe':
      case 'object':
      case 'webview':
      case 'embed':
      case 'base':
        throw Error('请选用独立的玩家单页，不支持内嵌网页、对象或自定基址')
      case 'script': {
        if (attribute('src') !== undefined) throw Error('请先把脚本内联到玩家网页')
        const type = attribute('type')?.toLowerCase().trim()
        if (type && !['text/javascript', 'application/javascript', 'module'].includes(type)) break
        const js = contents(node)
        if (!js.trim()) break
        scripts.add(scriptHash(js))
        const pack = attribute('data-pack')
        if (pack !== undefined) {
          if (pack !== 'gzip') throw Error('只支持 data-pack="gzip" 压缩的玩家代码')
          const code = unpack(js, remaining)
          scripts.add(scriptHash(code.js))
          remaining -= code.bytes
        }
        if (scripts.size > 64) throw Error('内联脚本过多，请先合并后导出')
        break
      }
    }
  }
  if (main !== 1 || !canvas || !scripts.size) throw Error('没有找到玩家单页的主画布和入口')
  return { title, scripts: Array.from(scripts), sha256: digest(data) }
}

/** @brief 只接受命令行明确选择的一个常规文件。额外材料不会从源文件所在目录自动收集。 */
export async function load(html?: string, web?: string) {
  if (!!html === !!web) throw Error('请选择 --html=玩家单页 或 --web=网页包')
  const path = (html || web)!
  const meta = await stat(path)
  if (!meta.isFile() || !meta.size || meta.size > limit) throw Error('需要不超过 64 MiB 的常规文件')
  const input = await readFile(path)
  const files = web ? publicFiles(input) : new Map<string, Uint8Array>([['index.html', input]])
  const info = inspect(files.get('index.html')!)
  return { files, info, source: digest(input) }
}
