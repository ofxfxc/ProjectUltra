/** @file 显式本地脚本入口。与存档、地图和录制 JSON 导入完全分离。 */
import { readPlugin, readPluginSource, type Player } from '../player/index.ts'
import { InstalledFiles, exportEdition } from './publish.ts'
import { downloadFile } from './files.ts'

export function addonTools(player: Player) {
  const tr = player.i18n
  const open = document.getElementById('addon-load') as HTMLButtonElement
  const picker = document.getElementById('addon-file') as HTMLInputElement
  const list = document.getElementById('addon-active')!
  const included = new InstalledFiles()
  const bundle = document.getElementById('addon-pack')!
  const select = document.getElementById('addon-edition') as HTMLSelectElement
  const exportButton = document.getElementById('addon-export') as HTMLButtonElement
  const partial = document.getElementById('addon-partial')!
  const status = document.getElementById('addon-message')!
  let last = ''
  let key = '',
    args: Record<string, string> = {},
    locale = -1
  const message = (id: string, values: Record<string, string>, error = false) => {
    key = id
    args = values
    status.toggleAttribute('data-error', error)
    status.textContent = tr.t(id, values)
  }
  function show() {
    last = player.extensions.ids.join('|')
    locale = tr.version
    bundle.hidden = !last
    const complete = included.collect(player.extensions.snapshot())
    partial.hidden = !!complete
    exportButton.disabled = !complete?.length || open.disabled
    if (key) status.textContent = tr.t(key, args)
    list.replaceChildren(
      ...player.extensions.ids.map((name) => {
        const row = document.createElement('div'),
          label = document.createElement('code'),
          button = document.createElement('button')
        row.className = 'row'
        label.textContent = name
        button.textContent = tr.t('plugin.remove')
        button.onclick = () => {
          if (player.extensions.uninstall(name)) message('plugin.stopped', { name })
          else message('plugin.used', { name }, true)
          show()
        }
        row.append(label, button)
        return row
      }),
    )
  }
  exportButton.onclick = () => {
    const chosen = included.collect(player.extensions.snapshot())
    if (!chosen?.length || open.disabled) return
    try {
      const edition = select.value === 'nightline' || select.value === 'tidefold' ? select.value : 'game'
      const html = exportEdition(edition, chosen)
      const name =
        { game: 'Adventure', nightline: 'Nightline', tidefold: 'Tidefold' }[edition] + '-mod.html'
      downloadFile(name, html, 'text/html;charset=utf-8')
      message('plugin.packed', { name })
    } catch (error) {
      message('plugin.exportFailed', { reason: String(error) }, true)
    }
  }
  open.onclick = () => picker.click()
  picker.onchange = async () => {
    const files = Array.from(picker.files ?? [])
    picker.value = ''
    if (!files.length || open.disabled) return
    open.disabled = true
    exportButton.disabled = true
    try {
      const modules = []
      for (const file of files) {
        const source = await readPluginSource(file)
        const plugins = await readPlugin(new Blob([source.code]))
        modules.push({ source, plugins })
      }
      const names = player.extensions.install(...modules.flatMap((m) => m.plugins))
      for (const m of modules) included.add(m.source, m.plugins)
      message('plugin.ready', { name: names.join(' · ') })
    } catch (error) {
      const reason = String(error instanceof Error ? error.message : error)
      message('plugin.failed', { reason }, true)
      ;(player.battle?.events ?? player.arena?.events ?? player.game.events).diagnostics.fault(
        'module',
        'load',
        error,
        files.map((f) => f.name).join(', '),
      )
    } finally {
      open.disabled = false
      show()
    }
  }
  return () => {
    if (locale !== tr.version || last !== player.extensions.ids.join('|')) show()
  }
}
