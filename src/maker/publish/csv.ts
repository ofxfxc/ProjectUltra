/** @file 内部表格共用的文本清理。精确值取配套 JSON。 */
import { display } from './credits.ts'

/** @brief 表格软件可能在 CSV 引号内识别公式。先消除控制字符，再给危险前缀添加文本标记。 */
function cell(raw: string) {
  const value = display(raw)
  const text = /^[\p{Cf}\p{Z}\s]*[=+@\-＝＋－＠]/u.test(value) ? "'" + value : value
  return '"' + text.replaceAll('"', '""') + '"'
}

/** @brief 单元格内不产生控制符换行，UTF-8 签名帮助本地表格程序识别中文和日文。 */
export function csv(lines: readonly (readonly string[])[]) {
  return '\ufeff' + lines.map((cols) => cols.map(cell).join(',')).join('\r\n') + '\r\n'
}
