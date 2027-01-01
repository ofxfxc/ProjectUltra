/** @file 按引擎的公开模块边界列出技术材料，不读取账号、密钥、申请人身份或工作区外的参考项目。 */
import { lstat, readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { modules, groups } from '../modules.mjs'

function sha(data) {
  return createHash('sha256').update(data).digest('hex')
}

function revision() {
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  try {
    const head = git('rev-parse', '--verify', 'HEAD')
    const modified = !!git(
      'status',
      '--porcelain',
      '--untracked-files=all',
      '--',
      'package.json',
      'LICENSE',
      'tsconfig.lib.json',
      ...modules.map((m) => 'src/' + m),
    )
    return { head, modified }
  } catch {
    return null
  }
}
async function list(dir, out) {
  if (!(await lstat(dir)).isDirectory()) throw Error('源目录缺失或为符号链接 ' + dir)
  const children = await readdir(dir, { withFileTypes: true })
  for (const child of children) {
    const path = dir + '/' + child.name
    if (child.isSymbolicLink()) throw Error('无法确认符号链接来源 ' + path)
    if (child.isDirectory()) await list(path, out)
    else if (child.isFile() && ((/\.ts$/.test(path) && !/\.d\.ts$/.test(path)) || /\.json$/.test(path)))
      out.push(path)
  }
}

/** @brief 源文件按模块清单、各自的 index.ts、其余路径顺序收集，另存本地化词典和许可的指纹。 */
export async function gather() {
  if (!(await lstat('src')).isDirectory()) throw Error('无法确定源码目录')
  const entries = [],
    program = [],
    support = []
  for (const m of modules) {
    const base = 'src/' + m,
      entry = base + '/index.ts'
    const paths = []
    await list(base, paths)
    if (!paths.includes(entry)) throw Error('缺少公开入口 ' + entry)
    const start = program.length
    for (const file of [entry, ...paths.filter((p) => p !== entry).sort()]) {
      if (file.endsWith('.ts')) program.push(file)
      else support.push(file)
    }
    entries.push({ module: m, api: groups[m][0], first: start + 1, files: program.length - start })
  }
  const files = [],
    sheets = []
  let next = 1
  for (const path of [...program, ...support, 'LICENSE', 'tsconfig.lib.json', 'package.json']) {
    if (!(await lstat(path)).isFile()) throw Error('无法读取普通文件 ' + path)
    const data = await readFile(path)
    const row = { path, bytes: data.length, sha256: sha(data) }
    if (path.endsWith('.ts')) {
      const body = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(data)
      if (body.includes('\0') || /\r(?!\n)/.test(body)) throw Error('无法原样排版 ' + path)
      const lines = body ? body.split('\n').length - Number(body.endsWith('\n')) : 0
      sheets.push({ path, body })
      Object.assign(row, { first: next, lines })
      next += lines
    }
    files.push(row)
  }
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) throw Error('版本格式不明确')
  return { sheets, info: { version, revision: revision(), entries, files } }
}
