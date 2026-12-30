/** @file 本地文件也能在切换语言后保留可分享的地址。 */
const lang = document.querySelector('#lang')
const languages = ['zh-CN', 'en', 'ja']
const pages = ['Manual/README.html', 'Manual/docs/QUICKSTART.en.html', 'Manual/docs/QUICKSTART.ja.html']
function localize(code) {
  const idx = Math.max(0, languages.indexOf(code))
  lang.value = languages[idx]
  document.documentElement.lang = lang.value
  for (const el of document.querySelectorAll('[data-key]')) el.textContent = copy[el.dataset.key][idx]
  for (const a of document.querySelectorAll('[data-localize], a[href^="Manual/"]'))
    a.href = a.getAttribute('href').split('?')[0] + '?lang=' + lang.value
  document.querySelector('[data-guide]').href = pages[idx]
}
const currentLanguage = () =>
  location.hash.slice(1) || new URLSearchParams(location.search).get('lang') || 'zh-CN'
lang.addEventListener('change', () => {
  location.hash = lang.value
  localize(lang.value)
})
window.addEventListener('hashchange', () => localize(currentLanguage()))
localize(currentLanguage())
