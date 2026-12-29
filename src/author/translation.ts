/** @file 与 DOM 和文件系统无关的整包翻译交换格式。 */
import type { Dictionary, I18n, Plural } from '../engine/i18n.ts'
import { matchLocale } from '../engine/i18n.ts'
import { tags } from './catalogs.ts'

/** @brief 特定项目的一份独立翻译，不包含脚本、字体、设置或游戏进度。 */
export interface TranslationFile {
  format: 'ultra.locale/1'
  project: string
  locale: string
  messages: Dictionary
}

/** @brief 供宿主翻译的错误类型。key 表示有问题的词条或文件字段。 */
export class TranslationIssue extends RangeError {
  readonly reason: 'format' | 'project' | 'locale' | 'missing' | 'unknown' | 'text' | 'tags'
  readonly key: string
  constructor(reason: TranslationIssue['reason'], key: string) {
    super(reason + ' · ' + key)
    this.name = 'TranslationIssue'
    this.reason = reason
    this.key = key
  }
}

/** @brief 导出已注册词典的副本。使用实际登记的标记，不会把其他语言的备用词条写入文件。 */
export function exportTranslation(project: string, tr: I18n, tag = tr.locale): TranslationFile {
  const locale = matchLocale([tag])
  const messages = locale && tr.dictionary(locale)
  if (!messages || !locale) throw new TranslationIssue('locale', tag)
  return { format: 'ultra.locale/1', project, locale, messages }
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function text(value: unknown, expected: string, path: string) {
  if (typeof value !== 'string' || !value.trim()) throw new TranslationIssue('text', path)
  if (tags(value) !== tags(expected)) throw new TranslationIssue('tags', path)
  return value
}

const categories = new Set(['zero', 'one', 'two', 'few', 'many', 'other'])
function entry(value: unknown, original: string | Plural, key: string): string | Plural {
  if (typeof original === 'string') return text(value, original, key)
  if (!object(value) || !Object.hasOwn(value, 'other'))
    throw new TranslationIssue('missing', key + '.other')
  const variants: Record<string, string> & { other: string } = {
    other: text(value.other, original.other, key + '.other'),
  }
  for (const [form, message] of Object.entries(value)) {
    if (!categories.has(form)) throw new TranslationIssue('unknown', key + '.' + form)
    if (form !== 'other') variants[form] = text(message, original.other, key + '.' + form)
  }
  return variants
}

/**
 * @brief 在切换界面之前校验项目、语言、键、变量、逐字标签与复数分支，返回一份新对象。
 * @param reference 原始项目导出的一份完整语言包。
 * @param data JSON.parse 后的数据，允许更改 locale 并改变复数形式的数量。
 * @throws TranslationIssue 文件不兼容或译文损坏。失败时不改变任何已生效的词典。
 */
export function readTranslation(reference: TranslationFile, data: unknown): TranslationFile {
  if (!object(data) || data.format !== 'ultra.locale/1' || !object(data.messages))
    throw new TranslationIssue('format', 'format')
  if (data.project !== reference.project) throw new TranslationIssue('project', 'project')
  const locale = typeof data.locale === 'string' && matchLocale([data.locale])
  if (!locale) throw new TranslationIssue('locale', 'locale')
  const table = data.messages
  for (const key of Object.keys(table)) {
    if (!Object.hasOwn(reference.messages, key)) throw new TranslationIssue('unknown', key)
  }
  const messages = Object.fromEntries(
    Object.entries(reference.messages).map(([key, original]) => {
      if (!Object.hasOwn(table, key)) throw new TranslationIssue('missing', key)
      return [key, entry(table[key], original, key)]
    }),
  )
  return { format: 'ultra.locale/1', project: reference.project, locale, messages }
}
