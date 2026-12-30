/** @file 生成离线源码页。逐行保留原文件坐标，跨行字符串和注释在每行内独立闭合。 */
import ts from 'typescript'
import { posix as path } from 'node:path'

export const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const relative = (page, to) =>
  path.relative(path.dirname(page), to).split('/').map(encodeURIComponent).join('/')
const k = ts.SyntaxKind
function colour(token) {
  if (token === k.SingleLineCommentTrivia || token === k.MultiLineCommentTrivia) return 'comment'
  if ((token >= k.FirstTemplateToken && token <= k.LastTemplateToken) || token === k.StringLiteral)
    return 'string'
  if (token === k.NumericLiteral || token === k.BigIntLiteral) return 'number'
  if (token >= k.FirstKeyword && token <= k.LastKeyword) return 'key'
}

/** @brief 使用编译器的词法扫描器。未知扩展名按普通文本显示。 */
export function linesOf(file, source) {
  const input = source.replaceAll(/\r\n?/g, '\n').replace(/\n$/, '')
  if (!/\.(?:[cm]?[tj]s|json)$/.test(file)) return escape(input).split('\n')
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, input)
  const lines = [''],
    templates = []
  for (let token = scanner.scan(); token !== k.EndOfFileToken; token = scanner.scan()) {
    if (token === k.TemplateHead) templates.push(0)
    else if (templates.length) {
      if (token === k.OpenBraceToken) templates[templates.length - 1]++
      else if (token === k.CloseBraceToken) {
        if (templates.at(-1) > 0) templates[templates.length - 1]--
        else {
          token = scanner.reScanTemplateToken(false)
          if (token === k.TemplateTail) templates.pop()
        }
      }
    }
    const style = colour(token)
    for (const [i, part] of scanner.getTokenText().split('\n').entries()) {
      if (i) lines.push('')
      if (part)
        lines[lines.length - 1] += style ? `<i class="${style}">${escape(part)}</i>` : escape(part)
    }
  }
  return lines
}

export function codeView(page, file, source) {
  const lines = linesOf(file, source).map(
    (content, i) =>
      `<span class="line" id="L${i + 1}"><a href="#L${i + 1}">${i + 1}</a>${content}</span>`,
  )
  return `<h1>${escape(path.basename(file))}</h1><p><a href="${relative(page, file)}" download>${escape(file)}</a></p><pre tabindex="0">${lines.join('')}</pre>`
}
