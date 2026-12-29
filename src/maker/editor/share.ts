/** @file 文件只在浏览器本地读取和生成。对 HTML 只提取数据，不把输入提供的脚本放进 DOM。 */
import { fresh } from '../defaults.ts'
import { gameArchive, gamePage, importFile, issue, type Kit } from '../files.ts'
import { button, el, input, setText } from './dom.ts'
import type { Session } from './state.ts'
import type { Label } from './labels.ts'

function send(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

/** @brief 打开失败时保留当前进度。不完整的剧本仍可保存草稿。 */
export function files(s: Session, kit: Kit, settle: () => void) {
  const dialog = document.querySelector('dialog')!
  const picker = input('file')
  let notice = 0
  const toast = (key: Label) => {
    clearTimeout(notice)
    const output = el('note')
    output.hidden = false
    setText(output, s.tr(key))
    notice = window.setTimeout(() => (output.hidden = true), 4000)
  }
  function refresh() {
    const d = s.draft,
      t = s.tr
    input('multi').checked = d.multilingual
    setText(el('explain'), t(d.multilingual ? 'all' : 'one'))
    const why = issue(d)
    el('invalid').hidden = !why
    if (why) setText(el('invalid'), why.locale + ' · ' + t(why.key) + ' · ' + t(why.reason))
    for (const node of dialog.querySelectorAll<HTMLButtonElement>('[data-download]')) {
      node.disabled = node.dataset.download !== 'json' && !!why
    }
  }
  button('new').onclick = () => {
    s.replace(fresh(s.draft.locale))
    toast('made')
  }
  button('open').onclick = () => {
    settle()
    picker.click()
  }
  picker.onchange = async () => {
    const file = picker.files?.[0]
    picker.value = ''
    if (!file) return
    try {
      if (file.size > 4 * 1024 * 1024) throw Error('size')
      const next = importFile(await file.text())
      s.replace(next)
      toast('opened')
    } catch {
      toast('failed')
    }
  }
  input('multi').onchange = () => {
    const value = input('multi').checked
    s.edit((d) => {
      d.multilingual = value
    })
    refresh()
  }
  button('export').onclick = () => {
    settle()
    refresh()
    dialog.showModal()
  }
  button('close').onclick = () => dialog.close()
  for (const node of document.querySelectorAll<HTMLButtonElement>('[data-download]')) {
    node.onclick = () => {
      const d = s.draft
      const kind = node.dataset.download
      try {
        if (kind === 'html') send(d.id + '.html', gamePage(d, kit), 'text/html;charset=utf-8')
        else if (kind === 'zip')
          send(d.id + '.zip', new Uint8Array(gameArchive(d, kit)).buffer, 'application/zip')
        else send(d.id + '.json', JSON.stringify(d, null, 2) + '\n', 'application/json;charset=utf-8')
        if (dialog.open) dialog.close()
        toast('exported')
      } catch {
        if (dialog.open) dialog.close()
        toast('error')
      }
    }
  }
}
