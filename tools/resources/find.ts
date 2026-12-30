/** @file 按组保存筛选条件。仅更新现有节点的可见性，避免丢失选中的图集、音频位置或下载链接。 */
const normalized = (s: string) => s.normalize('NFKC').toLowerCase().trim()

/** @brief 以词项交集查找，#8 可精确选中第 8 号声线。 */
export function finder(input: HTMLInputElement, output: HTMLOutputElement) {
  const history = new Map<string, string>()
  let tab = '',
    empty = ''
  let index: { node: HTMLElement; text: string }[] = []
  const filter = () => {
    const terms = normalized(input.value).split(/\s+/).filter(Boolean)
    let n = 0
    for (const { node, text } of index) {
      node.hidden = !terms.every((term) =>
        /^#\d+$/.test(term) ? text.includes(' ' + term + ' ') : text.includes(term),
      )
      if (!node.hidden) n++
    }
    output.value = n ? n + ' / ' + index.length : empty
    history.set(tab, input.value)
  }
  input.oninput = filter
  input.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape') {
      input.value = ''
      filter()
    }
    if (e.key === 'Enter') {
      const first = index.find(({ node }) => !node.hidden)
      if (first?.node instanceof HTMLButtonElement) first.node.click()
    }
  }
  return (group: string, container: HTMLElement, aliases: string[], label: string, none: string) => {
    tab = group
    empty = none
    input.setAttribute('aria-label', label)
    input.setAttribute('aria-controls', container.id)
    input.placeholder = label
    input.value = history.get(tab) ?? ''
    index = Array.from(container.querySelectorAll<HTMLElement>('button,a'), (node, i) => ({
      node,
      text: ' ' + normalized((node.textContent ?? '') + ' ' + aliases[i]) + ' ',
    }))
    filter()
  }
}
