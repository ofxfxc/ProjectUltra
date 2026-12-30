/** @file 显式本地脚本入口。与存档、地图和录制 JSON 导入完全分离。 */
import { readPlugin, type Player } from '../player/index.ts'

export function addonTools(player: Player) {
  const tr = player.i18n
  const open = document.getElementById('addon-load') as HTMLButtonElement
  const picker = document.getElementById('addon-file') as HTMLInputElement
  const list = document.getElementById('addon-active')!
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
  open.onclick = () => picker.click()
  picker.onchange = async () => {
    const files = Array.from(picker.files ?? [])
    picker.value = ''
    if (!files.length || open.disabled) return
    open.disabled = true
    try {
      const plugins = []
      for (const file of files) {
        if (!/\.(m?js)$/i.test(file.name)) throw new TypeError(file.name + ' · .js / .mjs')
        plugins.push(...(await readPlugin(file)))
      }
      const names = player.extensions.install(...plugins)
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
      show()
      open.disabled = false
    }
  }
  return () => {
    if (locale !== tr.version || last !== player.extensions.ids.join('|')) show()
  }
}
