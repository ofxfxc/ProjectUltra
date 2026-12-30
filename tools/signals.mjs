/** @file 从 GameEvents 及其继承的接口生成事件手册和工作台用的精简索引。 */
import ts from 'typescript'
import { readFileSync } from 'node:fs'
import { posix as path } from 'node:path'

/** @brief 仅提取具名信号。项目级的 user: 通道和 Topic 由其作者声明。 */
export function signals() {
  const locales = JSON.parse(readFileSync('tools/signals.json', 'utf8'))
  const byKey = new Map(),
    visited = new Set()
  function visit(file, name) {
    const id = file + '#' + name
    if (visited.has(id)) return
    visited.add(id)
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
    const spec = source.statements.find((s) => ts.isInterfaceDeclaration(s) && s.name.text === name)
    if (!spec) throw Error('无法读取事件表 ' + id)
    const modules = new Map()
    for (const node of source.statements) {
      if (!ts.isImportDeclaration(node)) continue
      const list = node.importClause?.namedBindings
      if (!list || !ts.isNamedImports(list)) continue
      for (const part of list.elements)
        modules.set(part.name.text, {
          file: path.join(path.dirname(file), node.moduleSpecifier.text),
          name: (part.propertyName ?? part.name).text,
        })
    }
    for (const parent of spec.heritageClauses?.flatMap((c) => c.types) ?? []) {
      const ref = parent.expression.getText()
      const origin = modules.get(ref) ?? { file, name: ref }
      visit(origin.file, origin.name)
    }
    for (const member of spec.members) {
      if (ts.isIndexSignatureDeclaration(member)) continue
      if (!ts.isPropertySignature(member) || !ts.isStringLiteral(member.name) || !member.type)
        throw Error('事件必须是具名的属性 ' + member.getText())
      const key = member.name.text
      if (byKey.has(key)) throw Error('事件重名 ' + key)
      const doc = ts.getJSDocTags(member).find((tag) => tag.tagName.text === 'brief')
      const zh = ts.getTextOfJSDocComment(doc?.comment)?.trim()
      const meta = locales[key]
      if (
        !/^[a-z]+:[a-zA-Z]+$/.test(key) ||
        !zh ||
        !meta?.target ||
        !meta?.en ||
        !meta?.ja ||
        typeof meta.cancel !== 'boolean'
      )
        throw Error('请检查事件名、@brief、目标、取消能力和两份译文 ' + key)
      const line = source.getLineAndCharacterOfPosition(member.getStart()).line + 1
      const type = member.type.getText().replace(/\s+/g, ' ')
      byKey.set(key, { key, zh, ...meta, type, file, line })
    }
  }
  visit('src/engine/events/game-events.ts', 'GameEvents')
  for (const key of Object.keys(locales))
    if (!byKey.has(key)) throw Error('事件已移除，请同步 tools/signals.json 中的 ' + key)
  return [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : 1))
}

/** @brief 对照运行时行为维护取消标记和目标。字段类型与源码行号取自本次编译的输入。 */
export function signalGuide(entries = signals()) {
  const lines = [
    '# 事件索引',
    '[主页](../README.md) · [调用与因果](EVENTS.md) · [插件](PLUGINS.md) · [类型手册](API.md)',
    '当前有 ' +
      entries.length +
      ' 个具名事件，其中 ' +
      entries.filter((e) => e.cancel).length +
      ' 个可以通过 `event.cancel()` 拦截。只想停止后续普通监听器时用 `event.stop()`。取消只能影响尚未发生的默认动作，无法撤回已经执行的脚本。',
    '点击事件名查看声明。`target` 用于精确过滤，可能是字符串、编号或对象本身。`data` 是监听器读写的参数。部分目标依赖上下文，可能为空。标有「直订」的事件只有在显式注册该事件时才会采样，打开全局跟踪不能替代订阅。',
    '工作台按 F3 打开「事件索引」。可以用三种语言查找，也能从跟踪记录定位到某个事件。另见 [脚本自定义通道](../src/engine/events/game-events.ts) 和 [Topic](API.md#engine-Topic)。',
    '## 用法',
    "```ts\nimport type { Plugin } from 'project-ultra'\n\nexport const inspect: Plugin = {\n  id: 'tutorial/inspect', api: 1,\n  setup(api) {\n    api.on('menu:open', ({ data, target }) => {\n      console.log(target, data.path)\n    })\n  },\n}\n```",
  ]
  const groups = Array.from(new Set(entries.map((e) => e.key.split(':')[0])))
  const anchor = (key) => 'signal-' + key.replace(':', '-')
  lines.push(groups.map((g) => '[`' + g + '`](#' + anchor(g) + ')').join(' · '))
  for (const group of groups) {
    lines.push('<a id="' + anchor(group) + '"></a>\n\n## ' + group)
    const rows = [
      '| 事件 | 触发时机和可改参数 | 可取消 | target | data |',
      '| --- | --- | --- | --- | --- |',
    ]
    for (const item of entries.filter((e) => e.key.startsWith(group + ':'))) {
      const { key, file, line, zh, target, cancel, type, direct } = item
      rows.push(
        '| <a id="' +
          anchor(key) +
          '"></a>[`' +
          key +
          '`](../' +
          file +
          '#L' +
          line +
          ')' +
          (direct ? ' 直订' : '') +
          ' | ' +
          zh +
          ' | ' +
          (cancel ? '是' : '—') +
          ' | `' +
          target +
          '` | `' +
          type.replaceAll('|', '\\|') +
          '` |',
      )
    }
    lines.push(rows.join('\n'))
  }
  return lines.join('\n\n') + '\n'
}
