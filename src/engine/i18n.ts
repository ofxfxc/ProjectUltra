import { engineMessages } from './locales/index.ts'

/** @brief 可翻译的文本。普通字符串按原文显示，@键名 延迟翻译，@@ 表示字面量 @。 */
export type Text = string | Message
/** @brief 支持嵌套消息。values.count 是可选的基数词复数选择器。 */
export interface Message {
  key: string
  values?: Readonly<Record<string, Text | number>>
}
/** @brief 复数词条遵循 Unicode CLDR，缺少对应类别时使用 other。 */
export type Plural = Readonly<Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }>
/** @brief 一种语言的平铺词典，键名允许用点号分组。 */
export type Dictionary = Readonly<Record<string, string | Plural>>
/** @brief 以 BCP 47 语言标记索引的语言包。 */
export type Catalog = Readonly<Record<string, Dictionary>>

function normalize(locale: string) {
  try {
    return Intl.getCanonicalLocales(locale.replaceAll('_', '-'))[0]
  } catch {
    return undefined
  }
}

/**
 * @brief 每个游戏独立的词典。按完整语言标记、主语言、备选语言、简中顺序查询。
 * @details 只替换已有变量，不执行模板代码。翻译与剧本状态分开，切换时不重放奖励或遭遇。
 */
export class I18n {
  private current = 'zh-CN'
  private fallback = 'zh-CN'
  private readonly dictionaries = new Map<string, Map<string, string | Plural>>()
  private readonly plurals = new Map<string, Intl.PluralRules>()
  private order: string[] = []
  private generation = 0

  /** @brief 按从左到右的优先级叠加语言包。首个语言标记也是项目的备选语言。 */
  constructor(locale = 'zh-CN', ...packs: (Catalog | undefined)[]) {
    this.fallback = normalize(locale) ?? this.fallback
    this.current = this.fallback
    this.add(engineMessages)
    for (const pack of packs) if (pack) this.add(pack)
  }

  /** @brief 当前请求的语言标记。 */
  get locale() {
    return this.current
  }
  /** @brief 当前可用的所有语言。 */
  get locales() {
    return [...this.dictionaries.keys()]
  }
  /** @brief 每次加载语言包或切换语言均递增，可用于清除排版缓存。 */
  get version() {
    return this.generation
  }

  private refresh() {
    const order = new Set<string>()
    for (const locale of [this.current, this.fallback, 'zh-CN']) {
      let tag = locale
      while (tag) {
        order.add(tag)
        const end = tag.lastIndexOf('-')
        if (end < 0) break
        tag = tag.slice(0, end)
      }
      if (!this.dictionaries.has(tag)) {
        const regional = this.locales.find((name) => name.startsWith(tag + '-'))
        if (regional) order.add(regional)
      }
    }
    this.order = [...order]
    this.generation++
  }

  /** @brief 载入或覆盖部分词条。非法语言标记将被忽略。 */
  add(pack: Catalog) {
    for (const [tag, table] of Object.entries(pack)) {
      const locale = normalize(tag)
      if (!locale) continue
      const entries = this.dictionaries.get(locale) ?? new Map<string, string | Plural>()
      for (const [key, value] of Object.entries(table))
        entries.set(key, typeof value === 'string' ? value : { ...value })
      this.dictionaries.set(locale, entries)
    }
    this.refresh()
    return this
  }

  /** @brief 切换显示语言，非法标记返回 false 且保持原状。 */
  use(locale: string): boolean {
    const tag = normalize(locale)
    if (!tag) return false
    if (tag !== this.current) {
      this.current = tag
      this.refresh()
    }
    return true
  }

  /** @brief 翻译文本或消息引用。未提供的参数及打字机标签保持原样。 */
  resolve(value: Text): string {
    if (typeof value !== 'string') return this.t(value.key, value.values)
    if (value.startsWith('@@')) return value.slice(1)
    return /^@[\w.-]+$/.test(value) ? this.t(value.slice(1)) : value
  }

  /** @brief 按键翻译，缺少词条时返回键名便于作者定位。 */
  t(key: string, values: Message['values'] = {}): string {
    for (const locale of this.order) {
      const entry = this.dictionaries.get(locale)?.get(key)
      if (entry === undefined) continue
      let text: string
      if (typeof entry === 'string') text = entry
      else {
        let rule = this.plurals.get(locale)
        if (!rule) {
          rule = new Intl.PluralRules(locale)
          this.plurals.set(locale, rule)
        }
        const count = typeof values.count === 'number' ? values.count : 0
        text = entry[rule.select(count)] ?? entry.other
      }
      return text.replace(/\{([\w.-]+)\}/g, (match, id: string) => {
        if (!Object.hasOwn(values, id)) return match
        const value = values[id]
        return typeof value === 'number' ? String(value) : this.resolve(value)
      })
    }
    return key
  }
}
