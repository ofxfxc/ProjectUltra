/** @file 给可编辑的源工程设置独立的 npm 身份。工程名只作数据，不参与可执行命令、导入路径或存档定位。 */
import { strToU8 } from 'fflate'
import type { Draft } from '../project/draft.ts'
import type { Kit } from '../files.ts'
import type { PluginSource } from '../../player/plugin-pack.ts'
import { credits } from './credits.ts'
import { inventory } from './contents.ts'

/** @brief 工作目录有自己的作品版本。保留原锁文件的工具、引擎依赖与完整性字段。 */
export function sourceFiles(data: Draft, kit: Kit, plugins: readonly PluginSource[]) {
  const files: Record<string, Uint8Array> = {}
  const name = 'game-' + (data.imprint?.slug ?? data.id)
  for (const [path, text] of Object.entries(kit.files)) {
    const npm = path === 'package.json',
      lock = path === 'package-lock.json'
    if (npm || lock) {
      const config = JSON.parse(text)
      const id = { name, version: data.imprint?.version ?? config.version }
      Object.assign(config, id)
      if (lock && config.packages?.['']) Object.assign(config.packages[''], id)
      files[path] = strToU8(JSON.stringify(config, null, 2) + '\n')
    } else files[path === 'LICENSE' ? 'LICENSE-ProjectUltra.txt' : path] = strToU8(text)
  }
  files['CREDITS.txt'] = strToU8(credits(data, inventory(data, kit, plugins)))
  return files
}
