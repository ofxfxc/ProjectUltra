import { mkdirSync, writeFileSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed })
const labels = {
  return: '返回值',
  returns: '返回值',
  throws: '异常',
  note: '提示',
  warning: '注意',
  see: '另见',
  deprecated: '已弃用',
  example: '示例',
  pre: '前置条件',
  post: '后置条件',
}

/** @brief 从声明的 Doxygen 注释中提取说明及参数，保留 Markdown 格式。 */
function describe(node) {
  const doc = ts.getJSDocCommentsAndTags(node).findLast(ts.isJSDoc)
  if (!doc) return ''
  const content = (item) => ts.getTextOfJSDocComment(item?.comment)?.trim() ?? ''
  const tags = doc.tags ?? []
  const brief = content(tags.find((tag) => tag.tagName.text === 'brief')) || content(doc)
  const notes = []
  for (const tag of tags) {
    const key = tag.tagName.text
    if (ts.isJSDocParameterTag(tag)) {
      notes.push(`- 参数 \`${tag.name.getText()}\`　${content(tag)}`)
    } else if (key === 'details') {
      notes.push(content(tag))
    } else if (Object.hasOwn(labels, key)) {
      notes.push(`- **${labels[key]}**　${content(tag)}`)
    }
  }
  return [brief, notes.join('\n')].filter(Boolean).join('\n\n')
}

function isPublic(member) {
  const hidden = ts.ModifierFlags.Private | ts.ModifierFlags.Protected
  return (
    !(ts.getCombinedModifierFlags(member) & hidden) &&
    !(member.name && ts.isPrivateIdentifier(member.name))
  )
}

/** @brief 以编译器生成的声明为准，展示推断类型，过滤类的非公开成员。 */
function render(node) {
  const print = (item) => printer.printNode(ts.EmitHint.Unspecified, item, node.getSourceFile())
  const name = node.name?.getText() ?? node.declarationList?.declarations[0].name.getText()
  const members =
    ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node)
      ? node.members.filter(isPublic)
      : undefined
  let signature = print(node)
  if (members) {
    const head = node.getText().slice(0, node.members.pos - node.getStart())
    signature = [head, ...members.map((item) => print(item).replace(/^/gm, '  ')), '}'].join('\n')
  }
  const parts = [
    `### \`${name ?? 'default'}\``,
    describe(node),
    '```ts\n' + signature.replace(/^export declare /, 'export ') + '\n```',
  ]
  for (const member of members ?? []) {
    const text = describe(member)
    if (text) parts.push(`#### \`${member.name?.getText() ?? 'constructor'}\``, text)
  }
  return parts.filter(Boolean).join('\n\n')
}

// 声明只在内存中处理，避免把 .d.ts 写进源码树。
const config = ts.getParsedCommandLineOfConfigFile(
  'tsconfig.json',
  {
    noEmit: false,
    declaration: true,
    emitDeclarationOnly: true,
    stripInternal: true,
    skipLibCheck: true,
  },
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (d) => {
      throw Error(String(d.messageText))
    },
  },
)
const program = ts.createProgram(config.fileNames, config.options)
const modules = new Map()
const result = program.emit(undefined, (file, text, _bom, _error, sources) => {
  const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const entries = tree.statements.filter(
    (node) => ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export,
  )
  if (!entries.length) return
  const path = relative('.', sources[0].fileName).split(sep).join('/')
  const parts = entries.map(render)
  // 编译器可能在公开签名中保留未导出的简写，如 Ctx。
  const aliases = tree.statements.filter(
    (node) => ts.isTypeAliasDeclaration(node) && !entries.includes(node),
  )
  if (aliases.length) {
    parts.unshift(
      '签名中使用的本地类型\n\n```ts\n' + aliases.map((node) => node.getText()).join('\n') + '\n```',
    )
  }
  modules.set(path, parts.join('\n\n'))
})
const errors = [...config.errors, ...result.diagnostics]
if (errors.length) throw Error(ts.formatDiagnostics(errors, ts.createCompilerHost(config.options)))
if (!modules.size) throw Error('未找到公开接口，请检查 tsconfig.json 和源码导出。')
const output = ['# ProjectUltra API', '由源码注释自动生成。修改源码后运行 `npm run docs` 更新。']
for (const path of [...modules.keys()].sort()) output.push(`## [${path}](../${path})`, modules.get(path))
const markdown = output.join('\n\n') + '\n'
if (process.argv.includes('--stdout')) {
  process.stdout.write(markdown)
} else {
  mkdirSync('docs', { recursive: true })
  writeFileSync('docs/API.md', markdown)
}
