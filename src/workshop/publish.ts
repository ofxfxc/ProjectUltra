/** @file 只发行本次明确加载、完整安装且仍活跃的模块，排除卸载记录和调试现场。 */
import type { Plugin } from '../engine/index.ts'
import { pluginTag, type PluginSource } from '../player/plugin-pack.ts'

/** @brief 以实例跟踪来源。重装同名 ID 时不会找回上一份文件。 */
export class InstalledFiles {
  private readonly files = new WeakMap<Plugin, { source: PluginSource; plugins: readonly Plugin[] }>()

  /** @brief 由安装事务成功后的调用方提交模块原文。 */
  add(file: PluginSource, plugins: readonly Plugin[]) {
    const group = { source: { ...file, ids: plugins.map((p) => p.id) }, plugins }
    for (const p of plugins) this.files.set(p, group)
  }
  /** @brief 工厂内只卸载一部分时，阻止导出整份源码，避免在成品中复活未选择的功能。 */
  collect(active: readonly Plugin[]) {
    const live = new Set(active)
    const result = new Set<PluginSource>()
    for (const p of active) {
      const group = this.files.get(p)
      if (!group || !group.plugins.every((item) => live.has(item))) return undefined
      result.add(group.source)
    }
    return [...result]
  }
}

/** @brief 从构建时生成的玩家模板导出干净单页。只有字库数据复用工作台的内联资源。 */
export function exportEdition(
  edition: 'game' | 'nightline' | 'tidefold',
  files: readonly PluginSource[],
) {
  const data = document.getElementById('ultra-export')?.textContent
  const style = document.getElementById('page-style')?.textContent
  const font = style?.match(/data:font\/woff2;base64,([A-Za-z0-9+/=]+)/)?.[1]
  if (!data || !font || !files.length) throw Error('Missing game template, font or plugins')
  const kit: { tidefold: string; nightline: string; game: string; script: string } = JSON.parse(data)
  const template = kit[edition]
  return template
    .replace('ULTRA_FONT_DATA', () => font)
    .replace('<!-- SCRIPT -->', () => pluginTag(files) + kit.script)
}
