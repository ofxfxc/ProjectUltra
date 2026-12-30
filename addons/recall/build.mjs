/** @file 编译离线插件，不在构建时执行插件源码。 */
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

const file = 'dist/recall.mjs'
const result = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  target: 'es2022',
  format: 'esm',
  platform: 'browser',
  outfile: file,
  minify: process.argv.includes('--minify'),
  sourcemap: process.argv.includes('--debug') ? 'inline' : false,
  metafile: true,
  write: false,
  plugins: [
    {
      name: 'shared-engine',
      setup(b) {
        b.onResolve({ filter: /^project-ultra(\/|$)/ }, () => ({
          errors: [{ text: '请用 import type 声明类型，从入口函数的 kit 参数取得宿主运行时。' }],
        }))
      },
    },
  ],
})
const output = result.metafile.outputs[file]
if (!output?.exports.includes('default') || output.imports.length || result.outputFiles.length !== 1)
  throw Error('需要一个包含 default 导出的单文件模块。')
await mkdir('dist', { recursive: true })
await writeFile(file, result.outputFiles[0].contents)
console.log(file, output.bytes, 'bytes')
