/** @file 将 Git 的新增和替换行定位到完整分页。只比较已有提交，不修改、检出或向远端传送任何材料。 */
import { execFileSync } from 'node:child_process'
import { recordScope } from './scopes.mjs'
import { ranges } from './pages.mjs'

/** @brief 只解析零上下文补丁中当前版本的路径和区间。忽略删除行、二进制文件与文件内类似路径的源码。 */
export function changedLines(patch) {
  const result = new Map()
  let path,
    header = false
  for (const row of patch.split('\n')) {
    if (row.startsWith('diff --git ')) {
      header = true
      path = undefined
      continue
    }
    if (header && row.startsWith('+++ ')) {
      header = false
      if (row === '+++ /dev/null') continue
      const out = row.match(/^\+\+\+ b\/(src\/[^\t]+)\t?$/)
      if (!out) throw Error('不能定位当前文件，请核对 Git 路径和文件名')
      path = out[1]
      continue
    }
    if (path && row.startsWith('@@ ')) {
      const match = row.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/)
      if (!match) throw Error('无法读取变更区间 ' + path)
      const from = Number(match[1]),
        count = Number(match[2] ?? 1)
      if (count > 0) {
        const list = result.get(path) ?? []
        list.push({ from, to: from + count - 1 })
        result.set(path, list)
      }
    }
  }
  return result
}

/** @brief 只接收本地已有版本标签或完整提交号。基线和当前版本必须在同一条祖先链中。 */
export function compareRevision(ref, revision, id) {
  const scope = recordScope(id)
  if (!revision || revision.modified)
    throw Error('比较版本前请核实程序目录和版本文件的本地改动，并使用有 Git 历史的干净版本')
  if (!/^(?:v?\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?|[0-9a-f]{40}|[0-9a-f]{64})$/.test(ref))
    throw Error('请传入本地版本标签或完整提交号')
  const git = (...args) =>
    execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  const start = ref.includes('.') ? 'refs/tags/' + ref : ref
  let base
  try {
    base = git('rev-parse', '--verify', '--end-of-options', start + '^{commit}').trim()
    git('merge-base', '--is-ancestor', base, revision.head)
  } catch {
    throw Error('找不到可用的基线，或基线不属于当前提交的历史。请核对本地标签与提交。')
  }
  const patch = git(
    'diff',
    '-U0',
    '--no-ext-diff',
    '--no-textconv',
    '--no-color',
    '--find-renames',
    '--ignore-cr-at-eol',
    '--src-prefix=a/',
    '--dst-prefix=b/',
    base,
    revision.head,
    '--',
    ...scope.folders.map(({ key }) => 'src/' + key),
  )
  return { base, changes: changedLines(patch) }
}

/** @brief 按变更页的先后划分等长区间。每段选变更非空行较多的一页，保证不重复也不把空白修改当作内容。 */
export function selectRevisions(all, changes, limit = 50) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw RangeError('无效页数')
  const locations = []
  for (const page of all) {
    const count = page.lines.filter(
      ({ path, line, text }) =>
        text.trim() && changes.get(path)?.some((row) => row.from <= line && line <= row.to),
    ).length
    if (count) locations.push({ ...ranges(page), changed: count })
  }
  const selection = []
  if (locations.length >= limit)
    for (let i = 0; i < limit; i++) {
      const edge = (n) => Math.floor((n * locations.length) / limit)
      const group = locations.slice(edge(i), edge(i + 1))
      const best = group.reduce((a, b) => (a.changed >= b.changed ? a : b))
      selection.push(best.original)
    }
  return { locations, selection }
}
