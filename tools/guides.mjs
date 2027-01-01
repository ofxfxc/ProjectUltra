/** @file 检查 README、模板与手册中的相对路径。在内存中按实际发布包的声明编译 TypeScript 示例。 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve, relative } from 'node:path'
import ts from 'typescript'
import { checkShop } from './guide-demos.mjs'
import { editions } from './editions.mjs'
import { project } from '../src/example/project.ts'

const docs = [
  'README.md',
  'CONTRIBUTING.md',
  'tools/resources/README.md',
  'tools/maker/README.md',
  'starter/README.md',
  'addons/recall/README.md',
  ...readdirSync('docs', { recursive: true })
    .filter((name) => name.endsWith('.md'))
    .map((name) => join('docs', name)),
]
const snippets = new Map()
const problems = []
let links = 0
for (const file of docs) {
  const body = readFileSync(file, 'utf8')
  // 数字与可选入口从实际项目读取。旧版发行说明保留其当时的内容。
  if (file === 'docs/PLAY.md') {
    const specs = Object.values(project.encounters)
    const waves = specs.reduce((count, spec) => count + spec.waves.length, 0)
    const scenes = specs.reduce((count, spec) => count + (spec.scenarios?.length ?? 0), 0)
    const expected = waves + ' 个独立波次和 ' + scenes + ' 个实战情境'
    if (!body.includes(expected)) problems.push(file + ' 请更新练习数量，应为 ' + expected)
  }
  if (file === 'docs/BUILD.md') {
    const row = body.split('\n').find((line) => line.startsWith('| `--edition`')) ?? ''
    const choices = new Set([...row.matchAll(/`([a-z]+)`/g)].map((m) => m[1]))
    if (choices.size !== editions.length || editions.some((id) => !choices.has(id)))
      problems.push(file + ' 请同步 --edition 可选入口 ' + editions.join('、'))
  }
  const line = (index) => body.slice(0, index).split('\n').length
  for (const m of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split(/[?#]/)[0]
    if (!target || /^(?:[a-z]+:|\/\/)/i.test(target)) continue
    links++
    const path = resolve(dirname(file), decodeURIComponent(target))
    if (!existsSync(path)) problems.push(file + ':' + line(m.index) + ' 找不到 ' + target)
  }
  if (file === 'docs/API.md') continue
  for (const m of body.matchAll(/^```(?:ts|typescript)\r?\n([\s\S]*?)^```\s*$/gm)) {
    const offset = line(m.index)
    const name = resolve('__guide_' + snippets.size + '.ts')
    snippets.set(name, { file, offset, source: m[1] })
  }
}
if (!existsSync('dist/engine/index.d.ts')) throw Error('请先运行 npm run lib')
const compilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  moduleDetection: ts.ModuleDetectionKind.Force,
  allowImportingTsExtensions: true,
  resolveJsonModule: true,
  allowSyntheticDefaultImports: true,
  strict: true,
  skipLibCheck: true,
  verbatimModuleSyntax: true,
  noEmit: true,
}
const host = ts.createCompilerHost(compilerOptions)
const { fileExists, readFile } = host
// 教程在项目根目录运行。只为教学中的外部图集和地图提供同名虚拟输入。
const inputs = new Map([...snippets].map(([path, s]) => [path, s.source]))
inputs.set(resolve('vault.json'), readFileSync('src/example/vault.json', 'utf8'))
inputs.set(resolve('beetle.json'), '{}')
host.fileExists = (name) => inputs.has(resolve(name)) || fileExists(name)
host.readFile = (name) => inputs.get(resolve(name)) ?? readFile(name)
const program = ts.createProgram([...snippets.keys(), resolve('src/images.d.ts')], compilerOptions, host)
for (const d of ts.getPreEmitDiagnostics(program)) {
  const src = d.file
  const snippet = src && snippets.get(resolve(src.fileName))
  const id = snippet?.file ?? (src ? relative(process.cwd(), src.fileName) : 'ts')
  const row =
    src && d.start !== undefined
      ? src.getLineAndCharacterOfPosition(d.start).line + 1 + (snippet?.offset ?? 0)
      : 0
  problems.push(
    id + ':' + row + ' TS' + d.code + ' ' + ts.flattenDiagnosticMessageText(d.messageText, '\n'),
  )
}
if (problems.length) throw Error(problems.join('\n'))
checkShop(snippets)
console.log('手册校验通过，共 ' + links + ' 个本地链接，' + snippets.size + ' 段 TypeScript 示例。')
