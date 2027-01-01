/** @file 嵌入离线核对页的只有清单、许可与后备字体。 */
import type { Locale } from '../project/languages.ts'

/** @brief 外部标题、图集名和署名只写入转义后的 JSON，不能结束标签或影响脚本。 */
export function reviewPage(
  template: string,
  manifest: object,
  locale: Locale,
  font: string,
  notices: string,
) {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(font)) throw Error('font')
  const json = JSON.stringify({ locale, manifest, notices }).replaceAll('<', '\\u003c')
  return template.replace('ULTRA_LEDGER_FONT', () => font).replace('<!-- RECORD -->', () => json)
}
