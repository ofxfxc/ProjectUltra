/** @file 从一幕剧场的 JSON 底稿或内置范例生成配对的玩家文件与内部核对材料。 */
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { strFromU8, unzipSync } from 'fflate'
import { publicDraft, issue, importFile } from '../../src/maker/files.ts'
import { shelf } from '../../src/maker/examples/shelf.ts'
import { webPackage } from '../../src/maker/publish/web.ts'
import { reviewPackage } from '../../src/maker/publish/review.ts'
import { readPluginSource } from '../../src/player/plugin-pack.ts'
import { works } from './works.mjs'

const hash = (raw) => createHash('sha256').update(raw).digest('hex')
const size = 64 * 1024 ** 2
const string = { type: 'string' }

/** @brief 只认显式选择的单一来源。插件参数与磁盘顺序无关。 */
export function options(args) {
  const { values: v, tokens } = parseArgs({
    args,
    tokens: true,
    options: {
      draft: string,
      example: string,
      out: { ...string, default: 'dist' },
      plugin: { ...string, multiple: true, default: [] },
      expect: string,
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return v
  const seen = new Set()
  for (const token of tokens)
    if (token.kind === 'option' && token.name !== 'plugin') {
      if (seen.has(token.name)) throw Error('参数重复 --' + token.name)
      seen.add(token.name)
    }
  if (
    !v.out ||
    (v.draft === undefined) === (v.example === undefined) ||
    v.draft === '' ||
    v.example === ''
  )
    throw Error('请选择 --draft=一幕剧场.json 或 --example=样作名，并提供有效的输出目录。')
  if (v.example && !works.some((e) => e.title === v.example))
    throw Error('没有这个样作。用 --help 查看可用名称。')
  if (v.expect !== undefined && !/^[0-9a-f]{64}$/.test(v.expect))
    throw Error('--expect 需要网页 ZIP 的 64 位小写 SHA-256')
  return v
}

async function input(file, limit) {
  const info = await stat(file)
  if (!info.isFile() || info.size === 0 || info.size > limit)
    throw Error('需要非空常规文件，底稿和插件各自合计不超过 64 MiB。')
  const bytes = await readFile(file)
  if (bytes.length !== info.size) throw Error('读取期间文件大小已更改，请保存后再试。')
  return bytes
}

/** @brief 输入只提取 JSON 数据。禁止通过导入成品网页偷偷带入插件，只有 --plugin 指定的文件随作品分发。 */
export async function choose(v) {
  let story, origin
  if (v.draft !== undefined) {
    const raw = await input(v.draft, size)
    const body = new TextDecoder('utf-8', { fatal: true }).decode(raw)
    if (!body.trimStart().startsWith('{'))
      throw Error('需要一幕剧场保存的 JSON 底稿。请在创作页另存底稿后再导出。')
    try {
      story = importFile(body)
    } catch (error) {
      if (error instanceof SyntaxError) throw Error('JSON 格式错误，请检查文件编码与内容。')
      throw error
    }
    origin = { draft: hash(raw) }
  } else {
    const sample = works.find((e) => e.title === v.example)
    const entry = shelf.find((e) => e.id === sample?.key)
    if (!entry) throw Error('没有这个样作')
    story = entry.create('zh-CN', sample.save)
    origin = { example: v.example }
  }
  const problem = issue(publicDraft(story))
  if (problem) throw Error('尚有内容不能导出 ' + JSON.stringify(problem))
  const plugins = [],
    seen = new Set()
  let remaining = size
  for (const file of v.plugin) {
    const name = basename(file)
    const key = name.normalize('NFC').toLowerCase()
    if (seen.has(key)) throw Error('插件文件名重复 ' + name)
    const bytes = await input(file, remaining)
    remaining -= bytes.length
    const module = await readPluginSource(new File([bytes], name))
    plugins.push(module)
    seen.add(key)
  }
  return { story, plugins, origin }
}

/** @brief 核验生成器自己的压缩产物。路径仅从固定清单取得，绝不按归档中携带的名称写磁盘。 */
export async function edition({ story, plugins, origin }, kit, expect) {
  const web = webPackage(story, kit, plugins)
  const digest = hash(web.zip)
  if (expect !== undefined && digest !== expect)
    throw Error('网页 ZIP 与预期不符，实际 SHA-256 ' + digest)
  const check = await reviewPackage(story, kit, plugins)
  const files = unzipSync(web.zip)
  const records = unzipSync(check)
  const manifest = JSON.parse(strFromU8(records['manifest.json']))
  const name = story.id + '-web.zip'
  if (
    manifest.upload.sha256 !== digest ||
    manifest.upload.path !== name ||
    manifest.upload.bytes !== web.zip.length ||
    Object.keys(files).join('/') !== 'index.html/CREDITS.txt/NOTICES.txt' ||
    manifest.web.length !== 3 ||
    !records['Review.html']?.length
  )
    throw Error('核对包和网页包不匹配')
  for (const [path, raw] of Object.entries(files)) {
    const match = manifest.web.find((e) => e.path === path)
    if (
      match?.sha256 !== hash(raw) ||
      match.bytes !== raw.length ||
      hash(web.files[path]) !== match.sha256
    )
      throw Error('网页内容不匹配 ' + path)
  }
  const receipt = {
    format: 'project-ultra.edition/1',
    engine: kit.version,
    project: story.id,
    ...origin,
    plugins: plugins.map(({ name, code }) => ({ name, sha256: hash(code) })),
    web: manifest.upload,
    review: { path: story.id + '-review.zip', bytes: check.length, sha256: hash(check) },
  }
  const entries = new Map([
    ['Upload/' + name, web.zip],
    ['Play/index.html', files['index.html']],
    ['Internal/' + receipt.review.path, check],
    ['Internal/Review.html', records['Review.html']],
    ['Internal/manifest.json', records['manifest.json']],
    ['Internal/receipt.json', Buffer.from(JSON.stringify(receipt, null, 2) + '\n')],
  ])
  entries.set(
    'SHA256SUMS',
    Buffer.from([...entries].map(([p, raw]) => hash(raw) + '  ' + p + '\n').join('')),
  )
  return { entries, receipt, uncredited: manifest.uncredited.length }
}

/** @brief 全部写入并从磁盘读回核对后再公布目录。失败时只清理本次的临时文件夹。 */
export async function saveEdition(out, pack) {
  const base = resolve(out)
  await mkdir(base, { recursive: true })
  const tmp = await mkdtemp(join(base, '.edition-'))
  try {
    for (const d of ['Upload', 'Play', 'Internal']) await mkdir(join(tmp, d))
    for (const [p, raw] of pack.entries) {
      if (!/^(?:SHA256SUMS|(?:Upload|Play|Internal)\/[a-zA-Z0-9_-]+\.(?:html|zip|json))$/.test(p))
        throw Error('导出文件名错误')
      const file = join(tmp, p)
      await writeFile(file, raw, { flag: 'wx' })
      if (hash(await readFile(file)) !== hash(raw)) throw Error('写入后文件校验失败 ' + p)
    }
    const folder = join(base, 'edition-' + randomUUID())
    await rename(tmp, folder)
    return folder
  } catch (error) {
    await rm(tmp, { recursive: true, force: true })
    throw error
  }
}
