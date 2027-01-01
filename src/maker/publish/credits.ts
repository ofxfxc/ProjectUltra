/** @file 独立工程、网页和内部核对包使用同一份公开署名。 */
import type { Draft } from '../project/draft.ts'
import type { Entry } from './contents.ts'
import { waveLabel } from '../control-names.ts'
import { publishing } from './messages.ts'
/** @brief 表格保留原文于 JSON，面向人的输出去掉控制符与伪造阅读顺序的字符。 */
export const display = (raw: string) =>
  raw.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').trim()

/** @brief 只打印作品明确选择的公开信息。署名、权利归属和第三方许可分别处理。 */
export function credits(d: Draft, rows: Entry[], locale = d.locale) {
  const t = publishing(locale)
  const lines = [display(d.lines[locale].title)]
  const info = d.imprint
  if (info?.version) lines.push(t('release.version') + ' ' + info.version)
  if (info?.byline) lines.push(info.byline)
  if (info?.notice) lines.push('', info.notice)
  lines.push('', t('release.credits'), '')
  for (const r of rows) {
    if (r.kind === 'game') continue
    const wave = r.kind === 'chart' ? d.waves[Number(r.id) - 1] : undefined
    lines.push(t(`release.${r.kind}`) + ' · ' + display(wave ? waveLabel(wave, locale) : r.label))
    if (r.credit) for (const line of r.credit.split(/\r?\n/)) lines.push('  ' + display(line))
  }
  return lines.concat('', t('release.disclosure'), '').join('\n')
}
