import { matchLocale, type I18n } from '../engine/i18n.ts'

/**
 * @brief 根据已注册的语言包重建浏览器选择器，保留原有的自定义语种名称。
 * @param field 宿主的下拉选择器，可预先提供简短的显示名。
 * @param tr 当前游戏的词典。
 * @param preferred 首选标记，一般来自查询参数或上次偏好。
 * @param available 只显示这些语言，默认提供全部已注册语言。
 * @return 已选中的规范标记。由宿主调用 tr.use 并刷新自己的界面。
 */
export function populateLanguages(
  field: HTMLSelectElement,
  tr: I18n,
  preferred?: string | null,
  available: readonly string[] = tr.locales,
) {
  const labels = new Map(Array.from(field.options, (el) => [el.value, el.text]))
  const languages = new Set(
    available.map((tag) => matchLocale([tag])).filter((tag): tag is string => !!tag),
  )
  const initial = matchLocale([...languages], preferred, tr.locale)
  if (!initial) throw RangeError('至少需要一种有效的语言')
  const options = Array.from(languages, (tag) => {
    const el = field.ownerDocument.createElement('option')
    el.value = el.lang = tag
    let label = labels.get(tag)
    if (!label && typeof Intl.DisplayNames === 'function') {
      label = new Intl.DisplayNames([tag], { type: 'language' }).of(new Intl.Locale(tag).baseName)
    }
    el.text = label || tag
    return el
  })
  field.replaceChildren(...options)
  field.value = initial
  return initial
}
