/** @file 静态核对解压的独立工程。只认本地导出目录，不解包依赖、不执行工程脚本或插件。 */
import { lstat, readdir, readFile, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { filePath, line, record } from '../review/catalogue.ts'
import { draftFile, gameArea, gameParts } from './parts.ts'

const sha = (raw) => createHash('sha256').update(raw).digest('hex')
const rootFiles = new Set([
  'index.html',
  'plugins.json',
  'tsconfig.json',
  'package.json',
  'package-lock.json',
  'build.mjs',
  'output.mjs',
  'modules.mjs',
  'README.md',
  '.gitignore',
  'LICENSE-ProjectUltra.txt',
])
const ignored = new Set(['.git', 'node_modules', 'dist'])
function accepted(path) {
  if (rootFiles.has(path) || /^CREDITS(?:\.[a-zA-Z0-9-]+)?\.txt$/.test(path)) return true
  if (/^vendor\/(?:NOTICES\.txt|pixel\.woff2|project-ultra-[a-zA-Z0-9.+-]+\.tgz)$/.test(path))
    return true
  if (/^plugins\/(?:README\.txt|[^/]+\.mjs)$/.test(path)) return true
  return /^src\/.+\.(?:tsx?|m?js|json|css|html)$/.test(path)
}
function readJSON(raw) {
  return record(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)))
}

/** @brief 逐个文件读入以限制峰值，保留被跳过的数量。目录链接和冲突的分项路径会使整次采集失败。 */
export async function gameSnapshot(folder, inspect) {
  const entries = new Map()
  let size = 0,
    skipped = 0,
    visited = 0
  let pkg, draft
  function add(path, raw, extra = {}) {
    if (entries.size >= 5000 || entries.has(path)) throw Error('工程项目重复或超过 5000 条')
    entries.set(path, { path, bytes: raw.byteLength, sha256: sha(raw), ...extra })
  }
  async function scan(prefix) {
    const root = join(folder, prefix)
    if (!(await lstat(root)).isDirectory()) throw Error('请选择解压后的真实目录')
    const names = await readdir(root)
    for (const name of names.sort()) {
      if (!prefix && ignored.has(name)) continue
      if (++visited > 20000) throw Error('工程目录过大')
      const key = filePath(prefix + name)
      const path = join(root, name)
      const info = await lstat(path)
      if (info.isSymbolicLink()) throw Error('请先排除工程中的符号链接')
      if (
        info.isDirectory() &&
        !name.startsWith('.') &&
        (!prefix ? ['src', 'plugins', 'vendor'].includes(name) : prefix.startsWith('src/'))
      ) {
        if (key.length > 340 || key.split('/').length >= 24) throw Error('子目录过深')
        await scan(key + '/')
        continue
      }
      if (
        !info.isFile() ||
        !accepted(key) ||
        key.includes('#') ||
        (name.startsWith('.') && key !== '.gitignore')
      ) {
        skipped++
        continue
      }
      if (info.size > 64 * 1024 * 1024 || (size += info.size) > 256 * 1024 * 1024)
        throw Error('工程超过核对容量')
      const buf = await readFile(path)
      if (buf.length !== info.size) throw Error('工程仍在改动，请用冻结副本')
      if (key === 'package.json') pkg = readJSON(buf)
      if (key === draftFile) draft = readJSON(buf)
      if (gameArea(key) === 'scripts') {
        const body = new TextDecoder('utf-8', { fatal: true }).decode(buf)
        if (body.includes('\0')) throw Error('源码不是纯文本')
        add(key, buf, {
          lines: body ? body.split(/\r\n|\n|\r/).length - Number(/[\r\n]$/.test(body)) : 0,
        })
      } else add(key, buf)
    }
  }
  await scan('')
  const library = pkg?.dependencies?.['project-ultra']
  if (
    !draft ||
    draft.format !== 'ultra.pier/1' ||
    typeof draft.id !== 'string' ||
    !/^pier-[a-f0-9]{16}$/.test(draft.id) ||
    typeof pkg?.name !== 'string' ||
    !/^game-[a-z0-9-]+$/.test(pkg.name) ||
    typeof library !== 'string' ||
    !/^file:vendor\/project-ultra-\d+\.\d+\.\d+(?:[-+][\w.-]+)?\.tgz$/.test(library) ||
    !entries.has(library.slice(5)) ||
    !entries.has('src/main.ts')
  )
    throw Error('请选择一幕剧场导出的完整独立工程')
  const title = line(draft.lines?.[draft.locale]?.title, 128, true)
  const version = line(pkg.version, 64, true)
  if (
    (draft.imprint?.version !== undefined && draft.imprint.version !== version) ||
    'game-' + (draft.imprint?.slug ?? draft.id) !== pkg.name
  )
    throw Error('作品信息与 package.json 不符，请核对版本和代号')
  for (const [key, value] of gameParts(draft)) add(key, Buffer.from(value))
  const gameKey = sha(JSON.stringify([draft.id, pkg.name]))
  return {
    gameKey,
    title,
    version,
    entries,
    library,
    skipped,
    ...(inspect && { layers: inspect(draft) }),
  }
}

/** @brief 对照同一引擎包的另一个工程，保留移除项和实际对照摘要。不同内容需要核实作者及许可。 */
export async function gamePair(project, base, inspect) {
  if (!project || !base || (await realpath(project)) === (await realpath(base)))
    throw Error('需要不同的 --project 和 --base 目录')
  const source = await gameSnapshot(project, inspect)
  const prior = await gameSnapshot(base)
  const library = source.library.slice(5)
  if (
    source.library !== prior.library ||
    source.entries.get(library).sha256 !== prior.entries.get(library).sha256
  )
    throw Error('请用相同引擎包导出的对照工程，另行核对版本升级')
  const files = []
  const scripts = { equal: 0, different: 0, new: 0 }
  for (const item of source.entries.values()) {
    const reference = prior.entries.get(item.path)?.sha256 ?? null
    if (item.lines !== undefined)
      scripts[!reference ? 'new' : reference === item.sha256 ? 'equal' : 'different']++
    files.push({ ...item, reference })
    prior.entries.delete(item.path)
  }
  const { title, version, gameKey, skipped } = source
  const manifest = {
    scope: 'game',
    gameKey,
    title,
    version,
    revision: null,
    entries: [{ module: 'game' }],
    programFiles: scripts.equal + scripts.different + scripts.new,
    pages: [],
    skipped,
    scripts,
    files,
    control: {
      gameKey: prior.gameKey,
      version: prior.version,
      skipped: prior.skipped,
      removed: [...prior.entries.values()],
    },
  }
  return { current: source, manifest }
}
