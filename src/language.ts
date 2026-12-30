import { populateLanguages, type Player } from './player/index.ts'
import { siteMessages } from './locales/index.ts'

const labels: Record<string, string> = {
  nav: 'mode',
  '#options': 'options',
  '#audio': 'audio',
  '#pause': 'pause',
  '#reset': 'reset',
  '#full': 'full',
  canvas: 'canvas',
  '#trial': 'encounter',
  '#settings': 'settings',
}

/** @brief 仅修改文本和辅助标签，不替换节点或事件处理器。 */
export function language(player: Player, refresh: () => void) {
  const tr = player.i18n
  tr.add(siteMessages)
  if (player.project.locales) tr.add(player.project.locales)
  const field = document.querySelector<HTMLSelectElement>('#language')!
  const preference = 'ultra:' + player.project.id + ':language'
  const request = new URLSearchParams(location.search).get('lang')
  let locale = request
  try {
    locale ??= localStorage.getItem(preference)
  } catch {
    /* 文件模式可禁用持久化。 */
  }
  const available = Object.keys(player.project.locales ?? {})
  const languages = () => (available.length ? [...available, ...tr.overlayLocales] : tr.locales)
  let applied = -1
  populateLanguages(field, tr, locale, languages())
  function apply() {
    const lang = field.value
    tr.use(lang)
    applied = tr.version
    document.documentElement.lang = lang
    for (const node of document.querySelectorAll<HTMLElement>('[data-i18n]'))
      node.textContent = tr.t(node.dataset.i18n!)
    for (const [query, key] of Object.entries(labels)) {
      const node = document.querySelector<HTMLElement>(query)!
      node.setAttribute('aria-label', tr.t('site.' + key))
      if (node.hasAttribute('title')) node.title = tr.t('site.' + key)
    }
    for (const pad of document.querySelectorAll<HTMLElement>('[data-key]'))
      pad.setAttribute('aria-label', tr.t('pad.' + pad.dataset.key))
    const names = { name: tr.t('title.name'), subtitle: tr.t('title.subtitle') }
    const adventure = document.documentElement.dataset.edition === 'game'
    document.title = adventure ? names.name : tr.t('site.title')
    for (const node of document.querySelectorAll('.chapter-name, #title h1'))
      node.textContent = names.name
    document.querySelector('#title span')!.textContent = names.subtitle
    for (const item of document.querySelectorAll<HTMLOptionElement>('#trial option'))
      item.text = player.project.encounters[item.value].enemies
        .map((enemy) => tr.resolve(enemy.name))
        .join(' / ')
    document.getElementById('toast')!.hidden = true
    refresh()
  }
  let temporary: string | undefined
  field.onchange = () => {
    apply()
    if (field.value === temporary || (available.length && !available.includes(field.value))) return
    try {
      localStorage.setItem(preference, field.value)
    } catch {
      /* 保留会话内语言。 */
    }
  }
  apply()
  const select = (tag: string, preview?: string) => {
    temporary = preview
    const entries = languages()
    populateLanguages(field, tr, tag, preview ? [...entries, preview] : entries)
    apply()
  }
  return Object.assign(select, {
    sync: () => {
      if (tr.version !== applied) select(tr.locale, temporary)
    },
  })
}
