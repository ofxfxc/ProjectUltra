/** @file 文本、图标和官方入口。所有用户填写的内容仅作为文本。 */
import { sources, type Source } from './sources.ts'
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const input = (id: string) => el<HTMLInputElement>(id)
export const select = (id: string) => el<HTMLSelectElement>(id)
export const btn = (id: string) => el<HTMLButtonElement>(id)
export const all = (selector: string) => document.querySelectorAll<HTMLButtonElement>(selector)
export const pressed = (element: HTMLElement, yes: boolean) =>
  element.setAttribute('aria-pressed', String(yes))
export function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', style = '') {
  const item = document.createElement(tag)
  if (text) item.textContent = text
  if (style) item.className = style
  return item
}
export function link(id: Source) {
  const [label, href] = sources[id],
    a = node('a', label)
  a.href = href
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.referrerPolicy = 'no-referrer'
  a.title = new URL(href).hostname
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('aria-hidden', 'true')
  const use = document.createElementNS(svg.namespaceURI, 'use')
  use.setAttribute('href', '#arrow')
  svg.append(use)
  a.append(svg)
  return a
}
export function addOptions(id: string, map: Record<string, string>) {
  for (const [value, text] of Object.entries(map)) select(id).add(new Option(text, value))
}
export function notify(message = '', error = false) {
  const box = el('notice')
  box.textContent = message
  box.classList.toggle('bad', error)
  box.hidden = !message
  if (message) box.scrollIntoView({ block: 'nearest' })
}
export function fail(e: unknown) {
  notify(
    e instanceof SyntaxError
      ? '无法读取，请使用本页另存的 plan.json。'
      : e instanceof Error
        ? e.message
        : '操作失败，请检查输入。',
    true,
  )
}
/** @brief 只向本机提供下载，不调用上传服务或本地持久化存储。 */
export function download(name: string, value: string | Uint8Array, type: string) {
  const url = URL.createObjectURL(
    new Blob([typeof value === 'string' ? value : new Uint8Array(value)], { type }),
  )
  const a = node('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
