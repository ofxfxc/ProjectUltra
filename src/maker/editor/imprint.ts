/** @file 只编辑能随游戏公开的内容。未通过校验的过渡输入不会覆盖最后一次有效草稿。 */
import {
  imprintFields,
  imprintLimits,
  validImprint,
  readImprint,
  type Imprint,
} from '../project/imprint.ts'
import { el, setText } from './dom.ts'
import type { Session } from './state.ts'

/** @brief 表单使用单独的生命周期。载入作品时才回填，不在翻页、换语言或插件检查时改写光标。 */
export function imprintForm(s: Session, changed: () => void, committed?: () => void) {
  const rows = imprintFields.map((key) => {
    const control = el<HTMLInputElement | HTMLTextAreaElement>('release-' + key)
    control.maxLength = imprintLimits[key]
    return { key, control }
  })
  const warning = el('imprint-alert'),
    preview = el('imprint-result')
  function read() {
    const value: Imprint = {}
    let bad: keyof Imprint | undefined
    for (const { key, control } of rows) {
      value[key] = control.value
      const valid = validImprint(key, control.value)
      control.setAttribute('aria-invalid', String(!valid))
      if (!valid) bad ??= key
    }
    warning.hidden = !bad
    preview.hidden = !!bad
    if (bad) {
      setText(
        warning,
        s.tr(
          bad === 'version'
            ? 'release.badVersion'
            : bad === 'slug'
              ? 'release.badSlug'
              : 'release.badText',
        ),
      )
      return
    }
    setText(preview, 'game-' + (value.slug || s.draft.id) + ' · ' + (value.version || '0.1.0'))
    return value
  }
  function keep() {
    const raw = read()
    if (!raw) return false
    const imprint = readImprint(raw)
    if (JSON.stringify(imprint) !== JSON.stringify(s.draft.imprint)) {
      s.edit((d) => {
        if (imprint) d.imprint = imprint
        else delete d.imprint
      })
      committed?.()
    }
    return true
  }
  for (const { control } of rows) {
    control.oninput = changed
    control.onchange = keep
  }
  return {
    open() {
      for (const { key, control } of rows) control.value = s.draft.imprint?.[key] ?? ''
    },
    valid: () => !!read(),
    keep,
  }
}
