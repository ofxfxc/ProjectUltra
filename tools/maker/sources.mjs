/** @file 按 TypeScript 引用重写独立工程的导入。在生成 ZIP 前拒绝对仓库私有模块的依赖。 */
import { readFile, readdir } from 'node:fs/promises'
import { join, posix } from 'node:path'
import ts from 'typescript'
import { aliases } from '../modules.mjs'

const entrypoints = new Map(Object.entries(aliases).map(([name, path]) => [posix.normalize(path), name]))
const base = 'src/maker/project'

/** @brief 列出真正的模块引用。包含类型、重导出和动态加载，不改对白和注释里的路径。 */
function imports(file, text) {
  const root = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
  const strings = []
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) strings.push(node.moduleSpecifier)
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      strings.push(node.argument.literal)
    } else if (ts.isExternalModuleReference(node)) {
      strings.push(node.expression)
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      strings.push(node.arguments[0])
    }
    ts.forEachChild(node, visit)
  }
  visit(root)
  return strings.map((node) => {
    if (!node || !ts.isStringLiteralLike(node)) throw Error(file + ' 独立工程的导入地址必须是字符串常量')
    const start = node.getStart(root)
    return {
      start: start + 1,
      end: node.end - 1,
      spec: node.text,
      line: root.getLineAndCharacterOfPosition(start).line + 1,
    }
  })
}

/** @brief 只复制命名合规的 TypeScript 源文件。不跟随符号链接。按 ZIP 内的路径解析库和本地文件。 */
export async function projectSources(root = base) {
  const files = {}
  async function collect(folder, prefix = '') {
    const rows = await readdir(folder, { withFileTypes: true })
    rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    for (const row of rows) {
      const key = prefix + row.name
      const file = join(folder, row.name)
      if (row.isDirectory() && /^[a-z][a-z0-9-]*$/.test(row.name)) {
        await collect(file, key + '/')
        continue
      }
      if (!row.isFile() || key === 'entry.ts' || !/^[a-z][a-z0-9-]*\.ts$/.test(row.name)) continue
      files['src/' + key] = await readFile(file, 'utf8')
    }
  }
  await collect(root)
  for (const [file, raw] of Object.entries(files)) {
    const folder = posix.dirname(file)
    const origin = posix.join(base, posix.relative('src', folder))
    let text = raw
    for (const { start, end, spec, line } of imports(file, raw).reverse()) {
      if (Object.hasOwn(aliases, spec)) continue
      const relative = spec.startsWith('./') || spec.startsWith('../')
      const source = relative ? posix.join(origin, spec) : undefined
      let name = entrypoints.get(source)
      if (source === 'starter/src/messages.ts') {
        const message = posix.relative(folder, 'src/messages.ts')
        name = message.startsWith('.') ? message : './' + message
      }
      if (name) text = text.slice(0, start) + name + text.slice(end)
      else if (!relative || !Object.hasOwn(files, posix.join(folder, spec)))
        throw Error(
          file +
            ':' +
            line +
            ' 无法在独立工程解析 ' +
            spec +
            '。请通过公开入口导入或将本地文件放入玩法目录',
        )
    }
    files[file] = text
  }
  return files
}
