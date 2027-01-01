/** @file 发行工作表的本地文件输入。一次选择只更新相应的状态，过期的异步结果不能决定当前版本。 */
import { send } from '../editor/download.ts'
import { csv } from '../publish/csv.ts'
import { display } from '../publish/credits.ts'
import { changeLabel, removed, versions } from './contrast.ts'
import { compare, changes, matches, resume, type ItemChange } from './compare.ts'
import { ledgerFile, keyOf, type Ledger, type Material } from './model.ts'
import { changesCsv, recordRows, paper } from './report.ts'
import type { Translate, Key } from './language.ts'

export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export interface Desk {
  t: Translate
  book: Ledger
  compared: () => void
  replace: (book: Ledger) => void
}

export function localFiles(desk: Desk) {
  const web = el<HTMLInputElement>('web'),
    prior = el<HTMLInputElement>('archive')
  const prompt = el<HTMLDialogElement>('confirm')
  const checked = el('checked'),
    compared = el('compared')
  let check: Key = 'unchecked',
    message: Key = 'priorHelp'
  let old: Ledger | undefined,
    isSheet = false
  let link = 0,
    attempt = 0,
    save: Key | undefined
  const base = () => 'Review-' + desk.book.project.replace(/[^a-z0-9-]/gi, '-').slice(0, 60)
  const get = (name: string, rows: string[][] | string) =>
    send(
      base() + '-' + name + '.csv',
      typeof rows === 'string' ? rows : csv(rows),
      'text/csv;charset=utf-8',
    )
  function refresh() {
    const { book, t } = desk
    el('saved').textContent = save ? t(save) : ''
    el('digest').textContent = book.upload.sha256 ?? t('unknown')
    checked.textContent = t(check)
    checked.className =
      check === 'match' ? 'good' : ['different', 'failed', 'unknown'].includes(check) ? 'warn' : ''
    el('delta').hidden = !old
    compared.textContent = t(message)
    compared.className = ['wrong', 'failed'].includes(message) ? 'warn' : ''
    if (!old) return
    const { items, same } = compare(book, old)
    compared.textContent = display(old.title + ' ' + old.version) + ' · ' + t(same ? 'one' : 'two')
    el('counts').textContent = changes
      .flatMap((k) => {
        const size = items.filter((c) => c.kind === k).length
        return size ? [t(k) + ' ' + size] : []
      })
      .join(' · ')
    removed(el('retired'), el('gone'), items, t)
    el('restore').textContent = t(same ? 'resume' : 'carry')
    el('restore').hidden = !isSheet
  }
  function dirty() {
    save = 'edit'
    el('saved').textContent = desk.t(save)
  }
  window.addEventListener('beforeunload', (e) => {
    if (save === 'edit') {
      e.preventDefault()
      e.returnValue = true
    }
  })
  el('save-work').onclick = () => {
    send(base() + '.json', JSON.stringify(desk.book, null, 2) + '\n', 'application/json;charset=utf-8')
    save = 'saved'
    refresh()
  }
  el('save-csv').onclick = () => get('rights', recordRows(desk.t, desk.book))
  el('changes').onclick = () => {
    if (old) get('changes', changesCsv(desk.t, desk.book, old))
  }
  el('print-file').onclick = () => window.print()
  window.addEventListener('beforeprint', () => {
    document.getElementById('print')?.remove()
    document.body.append(paper(desk.t, desk.book))
  })
  window.addEventListener('afterprint', () => document.getElementById('print')?.remove())
  el('verify').onclick = () => web.click()
  web.onchange = async () => {
    const f = web.files?.[0]
    web.value = ''
    if (!f) return
    const n = ++link
    check = 'checking'
    refresh()
    try {
      const result = await matches(f, desk.book.upload)
      if (n === link) check = result
    } catch {
      if (n === link) check = 'failed'
    }
    refresh()
  }
  el('prior').onclick = () => prior.click()
  let delta = new Map<string, ItemChange>()
  prior.onchange = async () => {
    const f = prior.files?.[0]
    prior.value = ''
    if (!f) return
    const n = ++attempt
    old = undefined
    delta.clear()
    desk.compared()
    message = 'checking'
    refresh()
    try {
      const r = await ledgerFile(f)
      if (n !== attempt) return
      const diff = compare(desk.book, r.book)
      old = r.book
      isSheet = r.sheet
      delta = new Map(diff.items.map((v) => [keyOf((v.now ?? v.then)!), v]))
    } catch {
      if (n === attempt) message = 'wrong'
    }
    refresh()
    desk.compared()
  }
  el('restore').onclick = () => {
    if (old && isSheet) prompt.showModal()
  }
  el('cancel').onclick = () => prompt.close()
  el('replace').onclick = () => {
    prompt.close()
    if (!old || !isSheet) return
    desk.replace(resume(desk.book, old))
    dirty()
    refresh()
  }
  function change(row: Material) {
    return changeLabel(delta.get(keyOf(row)), desk.t)
  }
  function describe(row: Material) {
    const entry = delta.get(keyOf(row))
    versions(el('contrast'), el('editions'), entry, desk.t)
    el('change').textContent = changeLabel(entry, desk.t, true)
  }
  function different(row: Material) {
    const item = delta.get(keyOf(row))
    return !!item && item.kind !== 'same'
  }
  return { refresh, dirty, change, describe, different, comparing: () => !!old }
}
