/** @file 文件只在浏览器本地读取和生成。对 HTML 只提取数据，不把输入提供的脚本放进 DOM。 */
import { dropDraft } from './drop.ts'
import { attachments } from './modules.ts'
import { lookFile, lookModule, importLook } from '../look-files.ts'
import { eighthBell } from '../examples/bell.ts'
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
  const modules = attachments(s, refresh)
  let pending = 0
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
      node.disabled = node.dataset.download !== 'json' && (!!why || modules.busy)
    }
  }
  const lookPicker = input('look-file')
  const issueBox = el('look-issue')
  button('look-import').onclick = () => {
    settle()
    issueBox.hidden = true
    lookPicker.click()
  }
  lookPicker.onchange = async () => {
    const file = lookPicker.files?.[0]
    lookPicker.value = ''
    if (!file) return
    issueBox.hidden = true
    const original = s.draft
    const request = ++pending
    try {
      if (file.size > 32768) throw Error('look.size')
      const look = importLook(await file.text())
      if (request !== pending) return
      if (s.draft !== original) {
        toast('lookChanged')
        return
      }
      s.edit((d) => {
        d.look = look
      })
      toast('lookRead')
    } catch (error) {
      if (request !== pending || s.draft !== original) return
      const which =
        error instanceof Error && /^look\b/.test(error.message) ? ' · ' + error.message.slice(0, 80) : ''
      setText(issueBox, s.tr('lookBad') + which)
      issueBox.hidden = false
    }
  }
  button('look-export').onclick = () => {
    const { look, id } = s.draft
    if (look) send(id + '-look.json', lookFile(look), 'application/json;charset=utf-8')
  }
  button('look-plugin').onclick = () => {
    if (s.draft.look)
      send(s.draft.id + '-look.mjs', lookModule(s.draft), 'text/javascript;charset=utf-8')
  }
  // 附件跟随各自的草稿。切换时仅交换引用，创作页不执行作者的 JS。
  let other: typeof modules.files = []
  function swap() {
    settle()
    pending++
    el('note').hidden = true
    const current = [...modules.files]
    modules.reset(other)
    other = current
    s.swap()
    button(s.temporary ? 'sample-back' : 'sample-open').focus()
  }
  button('sample-open').onclick = button('sample-back').onclick = swap
  button('sample-reset').onclick = () => {
    if (!s.temporary) return
    pending++
    modules.reset()
    s.replace(eighthBell(s.draft.locale))
  }
  button('new').onclick = () => {
    pending++
    modules.reset()
    s.replace(fresh(s.draft.locale))
    toast('made')
  }
  button('open').onclick = () => {
    settle()
    picker.click()
  }
  picker.onchange = () => {
    const file = picker.files?.[0]
    picker.value = ''
    if (file) void open(file)
  }
  dropDraft(
    dialog,
    (file) => void open(file),
    () => toast('failed'),
  )
  async function open(file: File) {
    const request = ++pending
    const original = s.draft
    try {
      // 剧本在脚本之前。大附件无需读进编辑器，纯 JSON 也不能被截断后当成完整文件。
      const limit = 4 * 1024 * 1024
      const head = await file.slice(0, limit).text()
      if (request !== pending) return
      if (s.draft !== original) {
        toast('draftChanged')
        return
      }
      if (file.size > limit && head.trimStart().startsWith('{')) throw Error('size')
      const next = importFile(head)
      settle()
      modules.reset()
      s.replace(next)
      toast('opened')
    } catch {
      if (request === pending) toast('failed')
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
    modules.show()
    refresh()
    dialog.showModal()
  }
  button('close').onclick = () => dialog.close()
  for (const node of document.querySelectorAll<HTMLButtonElement>('[data-download]')) {
    node.onclick = () => {
      const d = s.draft
      const kind = node.dataset.download
      try {
        if (kind === 'html')
          send(d.id + '.html', gamePage(d, kit, modules.files), 'text/html;charset=utf-8')
        else if (kind === 'zip')
          send(
            d.id + '.zip',
            new Uint8Array(gameArchive(d, kit, modules.files)).buffer,
            'application/zip',
          )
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
