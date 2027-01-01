import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// 无构建工具的宿主也可以单独引用默认触控样式。
await copyFile('src/player/controls/touch.css', 'dist/player/controls/touch.css')

// TypeScript 仅重写 JS 的导入路径。声明文件也应指向已编译模块。
for (const name of await readdir('dist', { recursive: true })) {
  if (!name.endsWith('.d.ts')) continue
  const file = join('dist', name)
  const content = await readFile(file, 'utf8')
  const fixed = content.replace(/((?:from\s+|import\()["']\.\.?\/[^"'\n]+)\.ts(["'])/g, '$1.js$2')
  if (fixed !== content) await writeFile(file, fixed)
}
