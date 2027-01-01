/** @file 同一份操作脚本可以配不同语言表。表中仅允许出现语言代码和给读者看的文字。 */
import { readTour, validLocale, type Tour } from './plan.ts'

const version = 'ultra.tour.translation/1'
const captions = ['chapter', 'shot', 'note'] as const
const tests = ['expect', 'until'] as const

/** @brief 收集实际出现的文字和语言条件，不猜测目标游戏语言、菜单位置或轮换顺序。 */
export function translationTemplate(plans: readonly Tour[]) {
  const words = new Set<string>()
  const locales = new Set<string>()
  for (const plan of plans) {
    words.add(plan.title)
    locales.add(plan.locale)
    for (const step of plan.steps) {
      for (const k of captions) if (step[k]) words.add(step[k])
      for (const k of tests) {
        const label = step[k]?.language
        if (label) locales.add(label)
      }
    }
  }
  const blanks = (keys: Set<string>) => Object.fromEntries(Array.from(keys, (k) => [k, '']))
  return { format: version, languages: blanks(locales), captions: blanks(words) }
}

function record(v: unknown, field: string) {
  if (
    !v ||
    typeof v !== 'object' ||
    Array.isArray(v) ||
    ![null, Object.prototype].includes(Object.getPrototypeOf(v))
  )
    throw Error('路线语言表需要对象 · ' + field)
  return v as Record<string, unknown>
}
function terms(r: Record<string, unknown>, field: 'languages' | 'captions') {
  const group = record(r[field], field)
  return (key: string) => {
    const value = group[key]
    if (!Object.hasOwn(group, key) || typeof value !== 'string' || !value.trim())
      throw Error('请补充路线语言表 · ' + field + ' · ' + key)
    if (field === 'languages' && !validLocale(value)) throw Error('无效的目标语言 · ' + key)
    return value
  }
}

/** @brief 复制后逐项替换，保留按键、步数、其他状态条件及玩家摘要。输出重新经过完整路线校验。 */
export function translate(plans: readonly Tour[], raw: unknown): Tour[] {
  const r = record(raw, 'translation')
  if (
    r.format !== version ||
    Object.keys(r).some((k) => !['format', 'languages', 'captions'].includes(k))
  )
    throw Error('请使用 ' + version)
  const locale = terms(r, 'languages'),
    word = terms(r, 'captions')
  return plans.map((input) => {
    const plan = readTour(input)
    plan.title = word(plan.title)
    plan.locale = locale(plan.locale)
    for (const step of plan.steps) {
      for (const key of captions) if (step[key]) step[key] = word(step[key])
      for (const k of tests) {
        const test = step[k]
        if (test?.language) test.language = locale(test.language)
      }
    }
    return readTour(plan)
  })
}
