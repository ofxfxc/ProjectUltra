/** @file 普通创作字段允许带缺省文字的变量。任意脚本或演出标记仍需从受支持的入口配置。 */
import { fieldDefaults } from '../engine/index.ts'

/** @brief 花括号错误与对白编辑器共用同一判定。 */
export function invalidLiteral(value: string) {
  return /[{}]/.test(fieldDefaults(value))
}

/** @brief 必填字段保存缺省文字。仅包含空白缺省值仍按空白处理。 */
export function blankLiteral(value: string) {
  return !fieldDefaults(value).trim()
}
