/** @file Tiled JSON 输入检查，不执行外部代码。 */
export type Json = Record<string, unknown>

export function object(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw TypeError('需要 Tiled JSON 对象')
  return value as Json
}

export function entries(value: unknown): Json[] {
  if (!Array.isArray(value)) throw TypeError('需要 Tiled JSON 数组')
  return value.map(object)
}

export function number(value: unknown, field: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw TypeError('无效数字 ' + field)
  return value
}

export function integer(value: unknown, field: string, min = 1) {
  const n = number(value, field)
  if (!Number.isSafeInteger(n) || n < min) throw RangeError('无效整数 ' + field)
  return n
}

export function string(value: unknown) {
  return typeof value === 'string' && value ? value : undefined
}
