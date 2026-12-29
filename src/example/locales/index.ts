import zh from './zh-CN.json' with { type: 'json' }
import en from './en.json' with { type: 'json' }
import ja from './ja.json' with { type: 'json' }

/** @brief 可在项目语言包中覆盖任何键。 */
export const exampleMessages = { 'zh-CN': zh, en, ja }
