/** @file 小型作品、弹幕和插件共用的字段读取器。错误中保留调用方传入的完整路径。 */
/** @brief 校验失败时用字段路径抛出 RangeError，并向 TypeScript 传递已知的窄化条件。 */
export function assertInput(ok: unknown, key: string): asserts ok {
  if (!ok) throw new RangeError(key)
}
/** @brief 读取 JSON 对象，排除数组与空值。保留原引用供调用方逐字段复制。 */
export function inputObject(value: unknown, key: string): Record<string, unknown> {
  assertInput(value !== null && typeof value === 'object' && !Array.isArray(value), key)
  return value as Record<string, unknown>
}
/** @brief 读取指定字符串选项，保留字面量类型。 */
export function inputChoice<T extends string>(list: readonly T[], value: unknown, key: string) {
  assertInput(typeof value === 'string' && list.includes(value as T), key)
  return value as T
}

/** @brief 校验闭区间内的安全整数，不转换字符串、不作四舍五入。 */
export function inputInteger(value: unknown, bounds: readonly [number, number], key: string) {
  const [min, max] = bounds
  assertInput(
    typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max,
    key,
  )
  return value
}
