/** @file 为每份内部包提供同一份隔离的本地工作表。构建时锁定执行脚本，不会执行外部文件。 */
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'

async function bundle(file) {
  const { outputFiles } = await build({
    entryPoints: ['src/maker/ledger/' + file],
    format: 'iife',
    bundle: true,
    minify: true,
    legalComments: 'none',
    charset: 'utf8',
    target: 'es2020',
    write: false,
  })
  if (outputFiles.length !== 1) throw Error('工作表必须为离线单页')
  return outputFiles[0].text
}
/** @brief 只把静态外壳嵌入创作页。导出内部包时再写入该作品本次发行的清单。 */
export async function ledgerTemplate() {
  const [source, license, css, js] = await Promise.all([
    readFile('src/maker/ledger/page.html', 'utf8'),
    readFile('LICENSE', 'utf8'),
    bundle('sheet.css'),
    bundle('main.ts'),
  ])
  const script = js.replace(/<\/script/gi, '<\\/script')
  const hash = createHash('sha256').update(script).digest('base64')
  const result = source
    .replace('<html lang="zh-CN">', () => '<html lang="zh-CN">\n<!--\n' + license + '\n-->')
    .replace('/* CSS */', () => css)
    .replace(/<script>\s*\/\* JS \*\/\s*<\/script>/, () => '<script>' + script + '</script>')
    .replace('__SCRIPT_HASH__', () => hash)
  if (
    !result.includes('<script>' + script + '</script>') ||
    !result.includes('<!-- RECORD -->') ||
    !result.includes('sha256-' + hash) ||
    !result.includes(css)
  )
    throw Error('工作表模板不完整')
  return result
}
