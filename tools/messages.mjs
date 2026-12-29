/** @file 检查不能通过遍历项目数据找到的文字，例如延迟执行的回调和宿主按钮。 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import ts from 'typescript'

/** @brief 返回可静态确定的词条引用和源码行。动态键另由项目验收覆盖。 */
export function references(path, source) {
  const result = []
  function requireKey(key, line) {
    result.push({ path, key, line })
  }
  if (path.endsWith('.html')) {
    for (const match of source.matchAll(
      /\bdata-(i18n|key|t|hint|scale|field|knob|choice)=["']([\w.-]+)["']/g,
    )) {
      const [, kind, name] = match
      if (kind === 'knob' && (name === 'x' || name === 'y')) continue
      const key = kind === 'choice' && name === 'mode' ? 'soul' : name
      requireKey(
        (kind === 'key' ? 'pad.' : kind === 'i18n' ? '' : 'maker.') + key,
        source.slice(0, match.index).split('\n').length,
      )
    }
    return result
  }
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const line = (n) => file.getLineAndCharacterOfPosition(n.getStart()).line + 1
  const argument = (node) => {
    if (!node) return
    if (ts.isParenthesizedExpression(node)) argument(node.expression)
    else if (ts.isConditionalExpression(node)) {
      argument(node.whenTrue)
      argument(node.whenFalse)
    } else if (ts.isStringLiteralLike(node)) requireKey(node.text, line(node))
  }
  function walk(node) {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 't'
    ) {
      argument(node.arguments[0])
    } else if (
      ts.isPropertyAssignment(node) &&
      node.name.getText() === 'key' &&
      ts.isObjectLiteralExpression(node.parent) &&
      node.parent.properties.every((p) => p.name && ['key', 'values'].includes(p.name.getText()))
    ) {
      argument(node.initializer)
    } else if (ts.isStringLiteralLike(node) && /^@[\w.-]+$/.test(node.text)) {
      if (
        !ts.isBinaryExpression(node.parent) ||
        node.parent.operatorToken.kind !== ts.SyntaxKind.PlusToken
      )
        requireKey(node.text.slice(1), line(node))
    }
    ts.forEachChild(node, walk)
  }
  walk(file)
  return result
}

/** @brief 扫描宿主和示例项目，按源文件和行号一次报告缺失的词条。 */
export async function checkReferences(known, root = 'src') {
  const issues = []
  let count = 0
  for (const file of (await readdir(root, { recursive: true })).sort()) {
    if (!/\.(ts|html)$/.test(file) || file.endsWith('.d.ts')) continue
    const path = join(root, file)
    for (const entry of references(path, await readFile(path, 'utf8'))) {
      count++
      const table = typeof known === 'function' ? known(file) : known
      if (!table.has(entry.key)) issues.push(path + ':' + entry.line + ' 缺少词条 ' + entry.key)
    }
  }
  if (issues.length) throw Error(issues.join('\n'))
  return count
}
