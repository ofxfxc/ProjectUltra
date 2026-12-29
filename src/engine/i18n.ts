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

/** @brief 精确地区、书写系统、主语言与最后的区域回退。只在切换语言时计算。 */
function candidates(tag: string, choices: readonly string[]) {
  const requested = new Intl.Locale(tag)
  const { language } = requested
  const { region, script } = requested.maximize()
  const order = new Set([tag, requested.baseName])
  const regions = choices.filter((key) => key.startsWith(language + '-'))
  if (script) {
    if (region && (requested.region || requested.script)) {
      order.add(language + '-' + script + '-' + region)
      order.add(language + '-' + region)
    }
    order.add(language + '-' + script)
    const close = regions.find((key) => new Intl.Locale(key).maximize().script === script)
    if (close && (!choices.includes(language) || new Intl.Locale(language).maximize().script !== script))
      order.add(close)
  }
  order.add(language)
  if (regions.length && !choices.includes(language)) order.add(regions[0])
  return [...order].filter((key) => choices.includes(key))
}

/**
 * @brief 在已提供的语言中匹配首个支持的偏好，支持区域与书写系统回退。
 * @param available 可用的 BCP 47 标记，通常来自项目词典。
 * @param preferred 按优先级排列的语言偏好，可包含空值、下划线和区域标记。
 * @return 规范化后的语言标记。全部未命中时返回第一种有效语言。
 */
export function matchLocale(available: readonly string[], ...preferred: (string | null | undefined)[]) {
  const choices = available.map(normalize).filter((tag): tag is string => !!tag)
  for (const preference of preferred) {
    const tag = preference && normalize(preference)
    if (!tag) continue
    const match = candidates(tag, choices)[0]
    if (match) return match
  }
  return choices.at(0)
}

/**
 * @brief 每个游戏独立的词典。按完整语言标记、书写系统、主语言、备选语言、简中顺序查询。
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
      for (const key of candidates(locale, this.locales)) order.add(key)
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

  /** @brief 导出一个语言的全部已登记词条。返回独立副本，不混入回退语言。 */
  dictionary(locale = this.current): Dictionary | undefined {
    const tag = normalize(locale)
    if (!tag) return
    const entries = this.dictionaries.get(tag)
    if (!entries) return
    return Object.fromEntries(
      Array.from(entries, ([key, value]) => [key, typeof value === 'string' ? value : { ...value }]),
    )
  }

  /** @brief 替换一种语言的整份词典。传入 undefined 移除该语言并重新计算回退顺序。 */
  replace(locale: string, dictionary: Dictionary | undefined) {
    const tag = normalize(locale)
    if (!tag) throw RangeError('无效的语言标记')
    if (dictionary) {
      this.dictionaries.set(tag, new Map())
      this.add({ [tag]: dictionary })
    } else {
      this.dictionaries.delete(tag)
      this.refresh()
    }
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
