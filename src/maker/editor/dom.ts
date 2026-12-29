/** @file 创作页小型控件工具。 */
import type { Label, translator } from './labels.ts'

export function el<T extends HTMLElement = HTMLElement>(id: string) {
  const node = document.getElementById(id)
  if (!node) throw Error(id)
  return node as T
}
export const button = (id: string) => el<HTMLButtonElement>(id)
export const select = (id: string) => el<HTMLSelectElement>(id)
export const input = (id: string) => el<HTMLInputElement>(id)

export function setText(node: HTMLElement, content: string) {
  if (node.textContent !== content) node.textContent = content
}
export function hint(node: HTMLElement, tip: string) {
  node.title = tip
  node.setAttribute('aria-label', tip)
}
export function translate(tr: ReturnType<typeof translator>) {
  for (const node of document.querySelectorAll<HTMLElement>('[data-t]')) {
    setText(node, tr(node.dataset.t as Label))
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-hint]')) {
    hint(node, tr(node.dataset.hint as Label))
  }
}
export function options(
  node: HTMLSelectElement,
  items: readonly string[],
  label: (v: string, i: number) => string,
) {
  node.replaceChildren(...items.map((value, i) => new Option(label(value, i), value)))
}
