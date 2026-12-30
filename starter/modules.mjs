/** @file 构建时只读取清单明确列出的本地模块，不在 Node 中运行插件。 */
import { lstat, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build } from 'esbuild'

/** @brief 清单顺序是模块求值顺序，setup 的依赖由游戏解析。空项目无需建立目录。 */
export async function readModules(root = '.') {
  const manifest = join(root, 'plugins.json')
  let text
  try {
    text = await readFile(manifest, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
  const names = JSON.parse(text)
  if (!Array.isArray(names)) throw Error('plugins.json 必须是文件名数组')
  const dir = join(root, 'plugins')
  if (names.length && !(await lstat(dir)).isDirectory()) throw Error('plugins 必须是工程内的目录')
  const seen = new Set()
  const files = []
  for (const name of names) {
    if (typeof name !== 'string' || !/^[^\\/\x00-\x1f:]+\.(?:m?js)$/i.test(name) || name.startsWith('.'))
      throw Error('plugins.json 只接受 plugins 目录中的 .mjs 或 .js 文件名')
    if (seen.has(name.toLowerCase())) throw Error('重复的插件文件名 ' + name)
    seen.add(name.toLowerCase())
    const file = join(dir, name)
    if (!(await lstat(file)).isFile()) throw Error('不是普通文件 ' + name)
    const code = await readFile(file, 'utf8')
    // 只检查模块边界和语法。发布和试装使用相同原文，不二次压缩或移除注释。
    const result = await build({
      stdin: { contents: code, sourcefile: name, loader: 'js' },
      write: false,
      format: 'esm',
      metafile: true,
      bundle: true,
      logLevel: 'silent',
      treeShaking: false,
      plugins: [
        {
          name: 'single-file',
          setup(b) {
            b.onResolve({ filter: /.*/ }, (args) => ({
              errors: [{ text: '请先把外部引用打包进单文件插件 ' + name + ' · ' + args.path }],
            }))
          },
        },
      ],
    })
    const output = Object.values(result.metafile.outputs)[0]
    if (!output.exports.includes('default')) throw Error('插件缺少 default 导出 ' + name)
    files.push({ name, code })
  }
  return files
}
