/** @file 保留玩法目录的模块边界。路径统一为 ZIP 格式，子目录也通过公开库入口引用引擎。 */
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const core = ['engine', 'player', 'kit', 'author']
/** @brief 只复制命名合规的 TypeScript 源文件。不跟随符号链接。 */
export async function projectSources(root = 'src/maker/project') {
  const files = {}
  async function collect(folder, prefix = '', up = '') {
    const rows = await readdir(folder, { withFileTypes: true })
    rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    for (const row of rows) {
      const key = prefix + row.name
      const file = join(folder, row.name)
      if (row.isDirectory() && /^[a-z][a-z0-9-]*$/.test(row.name)) {
        await collect(file, key + '/', up + '../')
        continue
      }
      if (!row.isFile() || key === 'entry.ts' || !/^[a-z][a-z0-9-]*\.ts$/.test(row.name)) continue
      let text = await readFile(file, 'utf8')
      for (const tag of core) {
        const name = tag === 'engine' ? 'project-ultra' : 'project-ultra/' + tag
        text = text.replaceAll("'" + up + '../../' + tag + "/index.ts'", "'" + name + "'")
      }
      text = text.replaceAll(
        "'" + up + "../../../starter/src/messages.ts'",
        "'" + (up || './') + "messages.ts'",
      )
      files['src/' + key] = text
    }
  }
  await collect(root)
  return files
}
