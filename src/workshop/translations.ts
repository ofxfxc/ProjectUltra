/** @file 在当前对话、菜单或战斗帧中试读整份译文。预览不写入本地进度或语言偏好。 */
import type { Player } from '../player/index.ts'
import { exportTranslation, readTranslation, TranslationIssue } from '../author/translation.ts'
import { downloadJSON, readJSON } from './files.ts'

/** @brief 导出当前语言。切换试译前校验所有词条并保留原有词典与语种。 */
export function translationTools(p: Player, selectLanguage: (tag: string, preview?: string) => void) {
  const tr = p.i18n,
    project = p.project.id
  const reference = exportTranslation(project, tr)
  const get = (id: string) => document.getElementById('translate-' + id)!
  const file = get('file') as HTMLInputElement
  const note = get('note')
  const restore = get('restore')
  let revert: (() => void) | undefined
  let wasPaused = false
  let original = tr.locale
  get('export').onclick = () => {
    const data = exportTranslation(project, tr)
    downloadJSON('locale-' + data.locale, data, true)
  }
  get('load').onclick = () => {
    wasPaused = p.paused
    p.pause(true)
    file.value = ''
    file.click()
  }
  file.oncancel = () => p.pause(wasPaused)
  file.onchange = async () => {
    try {
      const pack = readTranslation(reference, await readJSON(file.files?.[0]))
      if (!revert) original = tr.locale
      revert?.()
      const prior = tr.dictionary(pack.locale)
      revert = () => {
        tr.replace(pack.locale, prior)
      }
      tr.replace(pack.locale, pack.messages)
      selectLanguage(pack.locale, pack.locale)
      restore.hidden = false
      note.removeAttribute('data-error')
      note.textContent = tr.t('translate.live', {
        tag: pack.locale,
        count: Object.keys(pack.messages).length,
      })
    } catch (e) {
      note.setAttribute('data-error', '')
      note.textContent =
        e instanceof TranslationIssue
          ? tr.t('translate.' + e.reason, { id: e.key })
          : tr.t('translate.format')
    } finally {
      p.pause(wasPaused)
    }
  }
  restore.onclick = () => {
    if (!revert) return
    revert()
    revert = undefined
    selectLanguage(original)
    note.removeAttribute('data-error')
    note.textContent = ''
    restore.hidden = true
  }
}
