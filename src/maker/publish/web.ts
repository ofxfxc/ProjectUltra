/** @file 可直接交给 HTML5 平台的网页 ZIP。只包含实际玩家页面、署名与已有许可。 */
import { strToU8, zipSync } from 'fflate'
import type { PluginSource } from '../../player/plugin-pack.ts'
import { preparePage, type Kit } from '../files.ts'
import type { Draft } from '../project/draft.ts'
import { inventory, type Entry } from './contents.ts'
import { publishing } from './messages.ts'

/** @brief 表格保留原文于 JSON，面向人的输出去掉控制符与伪造阅读顺序的字符。 */
export const display = (raw: string) =>
  raw.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').trim()

function credits(d: Draft, rows: Entry[]) {
  const t = publishing(d.locale)
  const lines = [display(d.lines[d.locale].title), '', t('release.credits'), '']
  for (const r of rows) {
    if (r.kind === 'game') continue
    lines.push(t(`release.${r.kind}`) + ' · ' + display(r.label))
    if (r.credit) for (const line of r.credit.split(/\r?\n/)) lines.push('  ' + display(line))
  }
  return lines.concat('', t('release.disclosure'), '').join('\n')
}

export type WebFiles = Record<string, Uint8Array>
/** @brief 固定打包时间和顺序，在同一版工具中允许从同一草稿重建并逐字节核对。 */
export const pack = (files: WebFiles) => zipSync(files, { level: 3, mtime: new Date(2000, 0, 1) })

/** @brief 不会收录源码 ZIP、编辑稿或内部权属表。网页仍然可以被读回。 */
export function webPackage(d: Draft, kit: Kit, plugins: readonly PluginSource[] = []) {
  const { data, html } = preparePage(d, kit, plugins)
  const rows = inventory(data, kit, plugins)
  const files: WebFiles = {
    'index.html': strToU8(html),
    'CREDITS.txt': strToU8(credits(data, rows)),
    'NOTICES.txt': strToU8(kit.files['vendor/NOTICES.txt']),
  }
  return { data, files, rows, zip: pack(files) }
}
