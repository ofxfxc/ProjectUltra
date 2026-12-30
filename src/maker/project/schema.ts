/** @file 剧本里各个可选模块共用的导入校验。逐项读取并复制，不持有外部数据的引用。 */
/** @brief 字典、编辑界面与发布页使用相同的语言标记。 */
export const languages = ['zh-CN', 'en', 'ja'] as const
export type Locale = (typeof languages)[number]

export const menus = ['steady', 'drift', 'attack'] as const
export type Translation = Record<Locale, string>

export function valid(ok: unknown, key: string): asserts ok {
  if (!ok) throw new RangeError(key)
}
export function object(value: unknown, key: string): Record<string, unknown> {
  valid(value !== null && typeof value === 'object' && !Array.isArray(value), key)
  return value as Record<string, unknown>
}
export function pick<T extends string>(list: readonly T[], value: unknown, key: string) {
  valid(typeof value === 'string' && list.includes(value as T), key)
  return value as T
}

export function integer(value: unknown, bounds: readonly [number, number], key: string) {
  const [min, max] = bounds
  valid(typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max, key)
  return value
}

/** @brief 允许某种语言暂时留白，发行时由使用方决定回退词条。 */
export function translated(value: unknown, length: number, key: string): Translation {
  const source = object(value, key)
  const result = {} as Translation
  for (const locale of languages) {
    const text = source[locale]
    valid(typeof text === 'string' && text.length <= length && !/[\0\r]/.test(text), key + '.' + locale)
    result[locale] = text
  }
  return result
}

/** @brief 房间里可由规则、镜头和物件引用的角色标识。发起交互时排除队伍本身。 */
export function readActor(value: unknown, path: string, target = false) {
  const call = typeof value === 'string' && /^(guide|stray|prop-[a-z0-9]{1,24}(-prize)?)$/.test(value)
  valid(
    typeof value === 'string' && (call || (!target && (value === '$hero' || value === '$ally1'))),
    path,
  )
  return value
}
