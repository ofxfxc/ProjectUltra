/** @file 波次名称跟随实际谱面，编号仅用于排序。文字改变不会使已有录像过期。 */
import { waveNameLimit, waveNameValid } from '../../chart/backing.ts'
import { input, select } from './dom.ts'
import type { Session } from './state.ts'

export function waveOption(s: Session, at: number) {
  const { waves, locale } = s.draft
  const name = waves[at].names?.[locale]?.trim()
  return name ? at + 1 + ' · ' + name : s.tr('pattern') + ' ' + (at + 1) + ' / ' + waves.length
}

export function nameField(s: Session) {
  const field = input('wave-name')
  field.maxLength = waveNameLimit
  const sync = () => {
    const { locale, lines } = s.draft
    field.lang = locale
    field.placeholder = lines[locale].rain
    const value = s.score.names?.[locale] ?? ''
    if (field.value !== value) field.value = value
    field.setCustomValidity('')
  }
  function commit() {
    const value = field.value
    if (!waveNameValid(value)) {
      field.setCustomValidity(s.tr('waveInvalid'))
      field.reportValidity()
      return
    }
    field.setCustomValidity('')
    const index = s.index
    s.edit(
      (d) => {
        const score = d.waves[index]
        score.names = { ...score.names, [d.locale]: value }
      },
      'waveName/' + index + '/' + s.draft.locale,
    )
    select('wave').options[index].text = waveOption(s, index)
  }
  field.oninput = (e) => {
    if (!(e instanceof InputEvent && e.isComposing)) commit()
  }
  field.addEventListener('compositionend', commit)
  field.onblur = () => {
    s.history.split()
    sync()
  }
  return sync
}
