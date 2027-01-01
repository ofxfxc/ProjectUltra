/** @file 编辑器与发行署名共用操作名称，避免在授权表中把自由移动的模式 ID 当成许可。 */
import { languages, type Locale } from './project/languages.ts'
import type { Score } from './project/draft.ts'
export const controlNames = {
  free: ['自由移动', 'Free movement', '自由移動'],
  gravity: ['重力', 'Gravity', '重力'],
  guard: ['举盾', 'Shield', 'ガード'],
  shot: ['射击', 'Shoot', '射撃'],
  dash: ['冲刺', 'Dash', 'ダッシュ'],
  rail: ['轨道', 'Rails', 'レール'],
  light: ['光圈', 'Light', '光'],
} as const satisfies Record<Score['mode'], readonly [string, string, string]>

/** @brief 署名册使用各自发布语言中的波名，缺少翻译时只显示当前语种的操作方式。 */
export function waveLabel(w: Score, tag: Locale) {
  return [w.names?.[tag]?.trim(), controlNames[w.mode][languages.indexOf(tag)]]
    .filter(Boolean)
    .join(' · ')
}
