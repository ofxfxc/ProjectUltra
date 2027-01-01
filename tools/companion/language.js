/** @file 地址只保留语言。主页不会读取或解释外部文件。 */
const lang = document.querySelector('#language')
function choose() {
  const code =
    location.hash.slice(1) || new URLSearchParams(location.search).get('lang') || navigator.language
  lang.value = /^ja\b/i.test(code) ? 'ja' : /^zh\b/i.test(code) ? 'zh-CN' : 'en'
  document.documentElement.lang = lang.value
  for (const view of document.querySelectorAll('[data-lang]'))
    view.hidden = view.dataset.lang !== lang.value
  document.title = document.querySelector('main:not([hidden]) h1').textContent + ' · ProjectUltra'
}
lang.onchange = () => {
  location.hash = lang.value
  choose()
}
window.addEventListener('hashchange', choose)
choose()
