/** @file 工作台内的多语言事件索引。声明由同一批源码生成，游戏单页不打入该表。 */
import type { I18n } from '../engine/index.ts'
import { downloadFile } from './files.ts'
import { counterPlugin } from './probe.ts'

interface Reference {
  key: string
  target: string
  type: string
  zh: string
  en: string
  ja: string
  cancel: boolean
  direct?: boolean
  file: string
  line: number
}
declare const __SIGNALS__: readonly Reference[]

/** @brief 选择事件，定位到诊断面板，或把计数示例交给作者。筛选内容不进入导出的脚本。 */
export function signalTools(tr: I18n, trace: (name: string) => void) {
  const get = (name: string) => document.getElementById('signal-' + name)!
  const panel = document.getElementById('signals') as HTMLDetailsElement
  const box = get('search') as HTMLInputElement
  const choice = get('select') as HTMLSelectElement
  const only = get('veto') as HTMLInputElement
  const watch = get('trace') as HTMLButtonElement
  const save = get('export') as HTMLButtonElement
  const rows = __SIGNALS__
  const index = new Map(rows.map((entry) => [entry.key, entry]))
  const all = rows.map((entry) => ({
    entry,
    terms: [entry.key, entry.type, entry.target, entry.zh, entry.en, entry.ja, entry.file]
      .join(' ')
      .toLowerCase(),
  }))
  const lookup = document.getElementById('trace-doc') as HTMLButtonElement
  let language = -1
  let inspected = ''
  function describe() {
    const entry = index.get(choice.value)
    watch.disabled = save.disabled = !entry
    get('info').hidden = !entry
    if (!entry) return
    const locale = tr.locale.split('-')[0]
    get('key').textContent = entry.key
    const kind = get('kind')
    kind.textContent = tr.t(entry.cancel ? 'signals.request' : 'signals.fact')
    kind.toggleAttribute('data-request', entry.cancel)
    get('caption').textContent = entry[locale === 'ja' || locale === 'en' ? locale : 'zh']
    get('types').textContent =
      'target   ' + entry.target + '\ndata     ' + entry.type + '\n' + entry.file + ' #L' + entry.line
    get('direct').hidden = !entry.direct
  }
  function filter() {
    const query = box.value.trim().toLowerCase().split(/\s+/)
    const matched = all.filter(
      ({ terms, entry }) => (!only.checked || entry.cancel) && query.every((q) => terms.includes(q)),
    )
    const keep = choice.value
    choice.size = Math.max(1, Math.min(5, matched.length))
    choice.disabled = !matched.length
    choice.replaceChildren(...matched.map(({ entry }) => new Option(entry.key, entry.key)))
    const found = matched.findIndex(({ entry }) => entry.key === keep)
    choice.selectedIndex = matched.length ? Math.max(0, found) : -1
    get('total').textContent = matched.length + ' / ' + rows.length
    describe()
  }
  choice.onchange = describe
  box.oninput = only.onchange = filter
  watch.onclick = () => {
    if (choice.value) trace(choice.value)
  }
  save.onclick = () => {
    const name = choice.value
    if (!index.has(name)) return
    downloadFile('counter-' + name.replace(':', '-') + '.mjs', counterPlugin(name), 'text/javascript')
  }
  lookup.onclick = () => {
    if (!index.has(inspected)) return
    panel.open = true
    box.value = inspected
    only.checked = false
    filter()
    choice.value = inspected
    describe()
    choice.focus({ preventScroll: true })
    panel.scrollIntoView({ block: 'nearest' })
  }
  filter()
  return {
    link(key?: string) {
      inspected = key ?? ''
      lookup.disabled = !index.has(inspected)
    },
    refresh() {
      if (language === tr.version) return
      language = tr.version
      describe()
    },
  }
}
