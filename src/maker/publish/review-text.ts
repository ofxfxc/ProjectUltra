/** @file 逐条文案和剧情定位表只写入作者本地核对包。 */
import { strToU8 } from 'fflate'
import type { Draft } from '../project/draft.ts'
import { csv } from './csv.ts'
import { scriptReport } from './script.ts'
import { publishing } from './messages.ts'

/** @brief 同一词条可能有多个位置或复数形式，分成两张表按键关联。 */
export function reviewText(data: Draft) {
  const t = publishing(data.locale)
  const report = scriptReport(data)
  const primary = new Map<string, string>()
  const text: string[][] = [
    [
      t('release.language'),
      t('release.origin'),
      t('release.termKey'),
      t('release.plural'),
      t('release.plain'),
      t('release.raw'),
    ],
  ]
  for (const { locale, key, form, raw, plain, source } of report.text) {
    if (locale === data.locale && (!form || form === 'other')) primary.set(key, plain)
    text.push([locale, source, key, form ?? '', plain, raw])
  }
  const routes: string[][] = [
    [
      t('release.place'),
      t('release.object'),
      t('release.kind'),
      t('release.termKey'),
      t('release.parent'),
      t('release.trigger'),
      t('release.when'),
      t('release.effects'),
      t('release.plain') + ' · ' + data.locale,
    ],
  ]
  for (const { place, actor, kind, key, parent, trigger, when, effects } of report.cues)
    routes.push([
      place ?? '',
      actor ?? '',
      kind,
      key,
      parent ?? '',
      trigger ?? '',
      when ?? '',
      effects ?? '',
      primary.get(key) ?? '',
    ])
  return {
    counts: { format: report.format, text: report.text.length, cues: report.cues.length },
    files: {
      'script.json': strToU8(JSON.stringify(report, null, 2) + '\n'),
      'text.csv': strToU8(csv(text)),
      'routes.csv': strToU8(csv(routes)),
    },
  }
}
