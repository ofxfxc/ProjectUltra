/** @file 作品的公开发行信息。随剧本与游戏分发，只承认明列的字段。 */
import { object, valid } from './schema.ts'

/** @brief 作品的公开信息。工具链版本、存档编号和游戏版本分别管理。 */
export interface Imprint {
  /** @brief 供本地工具区分工程的短名。不会写入文件路径或更改老玩家的存档。 */
  slug?: string
  /** @brief 作品的发布版本，如 1.2.0 或 1.2.0-rc.1。 */
  version?: string
  /** @brief 公开署名。允许笔名、团队名等，不代表实际权属认定。 */
  byline?: string
  /** @brief 公开声明、鸣谢和授权说明，纯文本，可多行。 */
  notice?: string
}
export const imprintLimits = { slug: 48, version: 48, byline: 100, notice: 2400 } as const
export const imprintFields = Object.keys(imprintLimits) as (keyof Imprint)[]
const semver =
  /^(?:0|[1-9]\d{0,8})\.(?:0|[1-9]\d{0,8})\.(?:0|[1-9]\d{0,8})(?:-(?:[a-zA-Z0-9-]+)(?:\.[a-zA-Z0-9-]+)*)?$/

/** @brief 供导入器与表单共用。拒绝隐形换行、双向覆盖和不完整的 UTF-16 字符。 */
export function validImprint(key: keyof Imprint, value: string): boolean {
  if (
    value.length > imprintLimits[key] ||
    /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(
      value,
    )
  )
    return false
  if (key !== 'notice' && value.includes('\n')) return false
  if (!value) return true
  if (key === 'slug') return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  if (key === 'version')
    return (
      semver.test(value) &&
      !value
        .slice(value.indexOf('-') + 1)
        .split('.')
        .some((segment) => /^0\d+$/.test(segment))
    )
  return true
}
/** @brief 只复制公开字段。空白项和未选填的整块都省略，旧草稿保持原样。 */
export function readImprint(value: unknown): Imprint | undefined {
  if (value === undefined) return
  const raw = object(value, 'imprint')
  const result: Imprint = {}
  for (const key of imprintFields) {
    const text = raw[key]
    if (text === undefined) continue
    valid(typeof text === 'string' && validImprint(key, text), 'imprint.' + key)
    if (text.trim()) result[key] = text.trim()
  }
  return Object.keys(result).length ? result : undefined
}
