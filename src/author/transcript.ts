/** @file 导出逐条可检索的语言文本。无需启动游戏、载入插件或猜测复数类别。 */
import type { I18n } from '../engine/i18n.ts'
import { plainSpeech } from '../engine/typewriter.ts'
import { exportTranslation } from './translation.ts'

/** @brief 用语言、词条、复数类别三项定位。原文保留所有控制标记，便于精确比较。 */
export interface TranscriptEntry {
  locale: string
  key: string
  form?: Intl.LDMLPluralRule
  raw: string
  /** @brief 作为逐字对白播放时的可读模板。普通菜单项仍以 raw 为准。 */
  plain: string
}

/**
 * @brief 按词典中的实际记录导出静态文案，保留每个复数形式。不会混入备用语种或临时覆盖。
 * @param tr 播放器或独立工具使用的词典。
 * @param locales 待核对的语种，默认当前语种。规范化后去重，无效语种抛出 TranslationIssue。
 * @return 只含字符串的快照。未引用的词条也保留，无法推断哪些分支可达。
 */
export function transcript(tr: I18n, locales: readonly string[] = [tr.locale]): TranscriptEntry[] {
  const seen = new Set<string>()
  const rows: TranscriptEntry[] = []
  for (const language of locales) {
    const { locale, messages } = exportTranslation('', tr, language)
    if (seen.has(locale)) continue
    seen.add(locale)
    for (const [key, entry] of Object.entries(messages)) {
      if (typeof entry === 'string') rows.push({ locale, key, raw: entry, plain: plainSpeech(entry) })
      else
        for (const [form, raw] of Object.entries(entry))
          rows.push({ locale, key, form: form as Intl.LDMLPluralRule, raw, plain: plainSpeech(raw) })
    }
  }
  return rows
}
