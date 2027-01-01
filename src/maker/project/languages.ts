/** @file 不依赖播放器和编辑器的发行语言列表。 */
export const languages = ['zh-CN', 'en', 'ja'] as const
export type Locale = (typeof languages)[number]
