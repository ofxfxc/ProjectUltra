/** @file 静态手册全文目录。安装包提供 records，既不读取本地源码也不需要服务。 */
const base = document.currentScript.src
const search = document.querySelector('#search')
const hits = document.querySelector('#ultra-search-results')
const normalize = (text) => text.normalize('NFKC').toLowerCase()
const keys = records.map(([tag, label, , terms]) => {
  const name = normalize(label)
  return { name, text: name + ' ' + normalize(tag + ' ' + terms) }
})
function findResults() {
  hits.replaceChildren()
  const query = normalize(search.value).trim()
  if (!query) return
  const words = query.split(/\s+/)
  const best = []
  for (let i = 0; i < keys.length; ++i) {
    const { name, text } = keys[i]
    if (!words.every((word) => text.includes(word))) continue
    const rank = name === query ? 0 : name.startsWith(query) ? 1 : name.includes(query) ? 2 : 3
    best.push({ i, rank })
  }
  best.sort((a, b) => a.rank - b.rank || keys[a.i].name.length - keys[b.i].name.length)
  for (const { i } of best.slice(0, 60)) {
    const [label, title, url] = records[i]
    const link = document.createElement('a')
    const tag = document.createElement('small')
    link.href = new URL(url, base).href
    tag.textContent = label
    link.append(tag, title)
    hits.append(link)
  }
  if (!best.length) hits.textContent = hits.dataset.empty
}
function clearResults() {
  search.value = ''
  hits.replaceChildren()
}
search.addEventListener('input', findResults)
hits.addEventListener('click', (ev) => {
  if (ev.target.closest('a')) clearResults()
})
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.shiftKey || e.ctrlKey || e.metaKey || e.isComposing) return
  if (e.key === '/' && e.target !== search) {
    e.preventDefault()
    search.focus()
    search.select()
  }
  if (e.target !== search && !hits.contains(e.target)) return
  if (e.key === 'Escape') {
    clearResults()
    search.focus()
    return
  }
  if (e.target === search && e.key === 'Enter') {
    hits.querySelector('a')?.click()
    return
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (e.target === search) hits.querySelector('a')?.focus()
    else if (e.key === 'ArrowDown') e.target.nextElementSibling?.focus()
    else (e.target.previousElementSibling ?? search).focus()
  }
})
document.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
function jump() {
  try {
    const id = decodeURIComponent(location.hash.slice(1))
    const element = id && document.getElementById(id)
    if (!element) return
    if (element.closest('tr')) element.closest('tr').scrollIntoView({ block: 'center' })
    else element.scrollIntoView({ block: 'start' })
  } catch {
    /* 无法解码的地址片段不影响正文。 */
  }
}
if (location.hash) requestAnimationFrame(jump)
window.addEventListener('hashchange', jump)
