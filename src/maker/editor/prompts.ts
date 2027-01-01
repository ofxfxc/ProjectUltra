/** @file 对白、选招旁白与商店共用操作提示。沿用原输入控件和撤销栈。 */
import { defaultKeys } from '../../engine/index.ts'
import { keyActions, keyLabel, playerMessages, type KeyAction } from '../../player/index.ts'
import type { Locale } from '../project/draft.ts'
import { hint, options } from './dom.ts'
import { translator } from './labels.ts'
type Field = HTMLInputElement | HTMLTextAreaElement

const keys = Object.entries(defaultKeys)
const fallback = (action: KeyAction) => keyLabel(keys.find(([, a]) => a === action)?.[0])

/** @brief 用完整变量替换当前选区。若光标落在另一枚变量内，整体替换。超出原控件容量时拒绝。 */
export function insertPrompt(
  source: string,
  start: number,
  end: number,
  action: KeyAction,
  max: number,
) {
  if (
    !keyActions.includes(action) ||
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    end > source.length
  )
    return
  const text = '{bind:key.' + action + '=' + fallback(action) + '}'
  for (const tag of source.matchAll(/\{bind:[^{}\r\n]+\}/g)) {
    const left = tag.index!,
      right = left + tag[0].length
    if (left < start && start < right) start = left
    if (left < end && end < right) end = right
  }
  if (max >= 0 && source.length - end + start + text.length > max) return
  return { start, end, text }
}

/** @brief 当前编辑器语言改变时更新下拉选项。DOM 输入事件由各页面照常接收。 */
export function promptPicker(
  picker: HTMLSelectElement,
  field: Field,
  locale: Locale,
  split: () => void,
) {
  const t = translator(locale)
  if (picker.lang !== locale || !picker.options.length) {
    picker.lang = locale
    picker.classList.add('prompt-picker')
    const title = t('key.insert')
    hint(picker, title)
    options(picker, ['', ...keyActions], (k, i) =>
      i
        ? fallback(k as KeyAction) + '　' + playerMessages[locale][`controls.action.${k as KeyAction}`]
        : title,
    )
  }
  picker.onchange = () => {
    const key = picker.value as KeyAction
    picker.value = ''
    if (!key || field.readOnly || field.disabled) return
    const edit = insertPrompt(
      field.value,
      field.selectionStart ?? 0,
      field.selectionEnd ?? 0,
      key,
      field.maxLength,
    )
    field.focus({ preventScroll: true })
    if (!edit) {
      field.setCustomValidity(t('key.full'))
      field.reportValidity()
      field.setCustomValidity('')
      return
    }
    split()
    field.setRangeText(edit.text, edit.start, edit.end, 'end')
    field.dispatchEvent(new Event('input', { bubbles: true }))
    split()
  }
}
