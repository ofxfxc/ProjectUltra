/** @file 仅维护本次编辑会话的发行附件，不执行插件或写进草稿。 */
import { readPluginSource, type PluginSource } from '../../player/plugin-pack.ts'
import { button, el, input, setText } from './dom.ts'
import type { Session } from './state.ts'

/** @brief 选择前后可继续改稿。换工程时丢弃上一稿的文件和仍在进行的读取。 */
export function attachments(s: Session, refresh: () => void) {
  let epoch = 0
  let busy = false
  const sources: PluginSource[] = []
  const picker = input('modules-file')
  const choose = button('modules-add')
  const issue = el('modules-error')
  const list = el('modules-list')
  const count = el('modules-count')

  function show() {
    choose.disabled = busy
    issue.hidden = !issue.textContent
    setText(count, sources.length ? ' · ' + sources.length : '')
    list.replaceChildren(
      ...sources.map(({ name }, i) => {
        const row = document.createElement('li')
        const label = document.createElement('code')
        setText(label, name)
        const remove = document.createElement('button')
        remove.type = 'button'
        setText(remove, s.tr('removeModule'))
        remove.setAttribute('aria-label', s.tr('removeModule') + ' ' + (i + 1) + ' ' + name)
        remove.disabled = busy
        remove.onclick = () => {
          sources.splice(i, 1)
          show()
          ;(list.querySelectorAll('button')[Math.min(i, sources.length - 1)] ?? choose).focus()
        }
        row.append(label, remove)
        return row
      }),
    )
  }
  choose.onclick = () => picker.click()
  picker.onchange = async () => {
    const files = Array.from(picker.files ?? [])
    picker.value = ''
    if (!files.length || busy) return
    const round = ++epoch
    busy = true
    setText(issue, '')
    show()
    refresh()
    try {
      const batch = await Promise.all(files.map(readPluginSource))
      if (round === epoch) sources.push(...batch)
    } catch {
      if (round === epoch) setText(issue, s.tr('moduleInvalid'))
    } finally {
      if (round === epoch) {
        busy = false
        show()
        refresh()
      }
    }
  }
  return {
    get busy() {
      return busy
    },
    get files(): readonly PluginSource[] {
      return sources
    },
    show,
    reset(files: readonly PluginSource[] = []) {
      epoch++
      busy = false
      sources.splice(0, sources.length, ...files)
      setText(issue, '')
      el<HTMLDetailsElement>('modules').open = false
      show()
    },
  }
}
