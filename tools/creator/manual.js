/** @file 静态手册全文目录。安装包提供 records，既不读取本地源码也不需要服务。 */
const base = document.currentScript.src
const search = document.querySelector('#search')
const hits = document.querySelector('#ultra-search-results')
// 正文语言与工具界面独立。文件链接显式带语言，无需 file:// 下的共享存储。
const root = new URL('../', base).href
const selector = document.querySelector('#ui-lang')
const chosen = new URLSearchParams(location.search).get('lang')
const locale = languages.includes(chosen) ? chosen : document.documentElement.lang
const index = languages.indexOf(locale)
document.documentElement.lang = selector.value = locale
for (const item of document.querySelectorAll('[data-label]'))
  item.textContent = phrases[item.dataset.label][index]
const note = document.getElementById('body-language')
if (note) note.hidden = document.querySelector('.reading').lang === locale
search.setAttribute('aria-label', (search.placeholder = phrases.search[index]))
hits.dataset.empty = phrases.none[index]
selector.addEventListener('change', () => {
  const next = new URL(location.href)
  next.searchParams.set('lang', selector.value)
  location.assign(next.href)
})

function localized(address) {
  const url = new URL(address)
  if (!url.href.startsWith(root) || !url.pathname.endsWith('.html')) return address
  if (/\/QUICKSTART\.(en|ja)\.html$/.test(url.pathname)) return address
  url.searchParams.set('lang', locale)
  return url.href
}
for (const a of document.querySelectorAll('a[href$=".html"],a[href*=".html#"]'))
  a.href = localized(a.href)
const normalize = (text) => text.normalize('NFKC').toLowerCase()
const keys = records.map(([tag, label, url, terms]) => {
  const path = tag === 'Guide' ? url.split('.html')[0] : ''
  const titles = phrases[path] ?? []
  const name = normalize(titles[index] ?? label)
  return {
    name,
    title: titles[index] ?? label,
    text: normalize([label, tag, terms, ...titles].join(' ')),
  }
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
    const [label, , url] = records[i]
    const link = document.createElement('a')
    const tag = document.createElement('small')
    link.href = localized(new URL(url, base).href)
    tag.textContent = label
    link.append(tag, keys[i].title)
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
  if (location.hash === '#toc' && matchMedia('(max-width: 920px)').matches) {
    if (e.key === 'Escape' || e.key === '/') {
      e.preventDefault()
      document.querySelector('#close').click()
      document.querySelector('#open').focus()
    } else return
  }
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
if (matchMedia('(min-width: 921px)').matches)
  document.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
function jump() {
  try {
    const id = decodeURIComponent(location.hash.slice(1))
    if (id === 'toc') return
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
