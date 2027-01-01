/** @file 核对表的 DOM 操作和本地读取。使用 textContent 呈现路径、语言及作者填写的内容。 */
import { expect, record, type Item } from './catalogue.ts'
import { gameParts, draftPart } from '../game/parts.ts'
import { maxBytes } from './sheet.ts'

export const el = (id: string) => document.getElementById(id)!
export const input = (id: string) => el(id) as HTMLInputElement
export const button = (id: string) => el(id) as HTMLButtonElement
export const select = (id: string) => el(id) as HTMLSelectElement
export const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', css = '') => {
  const x = document.createElement(tag)
  x.textContent = text
  x.className = css
  return x
}
export function choices(id: string, keys: readonly string[], t: (s: string) => string) {
  const c = select(id)
  const value = c.value
  c.replaceChildren(...keys.map((key) => new Option(t(key), key)))
  if (keys.includes(value)) c.value = value
  c.setAttribute('aria-label', t(id === 'filter' ? 'status' : id === 'group' ? 'fileGroup' : id))
}

/** @brief 有损替换前列出全部目标。关闭对话框、按 Esc 或取消都不执行写入。 */
export function confirmChange(title: string, info: string, rows: string[]) {
  const d = el('confirm') as HTMLDialogElement
  el('heading').textContent = title
  el('why').textContent = info
  el('preview').textContent = rows.join('\n')
  d.returnValue = ''
  return new Promise<boolean>((resolve) => {
    d.addEventListener('close', () => resolve(d.returnValue === 'replace'), { once: true })
    d.showModal()
  })
}
export async function snapshot(file: File) {
  expect(file.size > 0 && file.size <= maxBytes)
  const bytes = await file.arrayBuffer()
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}
/** @brief 只计算一份本机凭据的内容摘要，不写入原件或文件名。 */
export async function fingerprint(file: Blob, acceptEmpty = false) {
  if ((!acceptEmpty && file.size < 1) || file.size > 64 * 1024 * 1024 || !globalThis.crypto?.subtle)
    throw Error('hashError')
  const bytes = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}

/** @brief 分项允许直接选完整剧本。本地按同一规则还原该 JSON 值，再比较长度和 SHA-256。 */
export async function matchesSource(file: Blob, item: Item) {
  if (item.reference !== undefined && item.path.startsWith(draftPart)) {
    if (!file.size || file.size > 64 * 1024 * 1024) return false
    const bytes = await file.arrayBuffer()
    try {
      const data = record(JSON.parse(new TextDecoder('utf8', { fatal: true }).decode(bytes)))
      if (data.format !== 'ultra.pier/1') return false
      const part = gameParts(data).get(item.path)
      if (part === undefined) return false
      file = new Blob([part])
    } catch {
      return false
    }
  }
  return file.size === item.bytes && (await fingerprint(file, true)) === item.sha256
}
