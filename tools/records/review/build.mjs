/** @file 构建独立离线核对页。只写入验证后的目录信息，原始 JSON、源码和作者证据均不会嵌入。 */
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { catalogue } from './catalogue.ts'
const resolve = (file) => fileURLToPath(new URL(file, import.meta.url))
const text = (file) => readFile(resolve(file), 'utf8')
/** @brief 先限定字段及脚本边界，再用最终代码的摘要授权页面脚本。 */
export async function reviewPage(raw) {
  const data = catalogue(raw)
  const [html, css, license, bundle] = await Promise.all([
    text('page.html'),
    text('page.css'),
    text('../../../LICENSE'),
    build({
      entryPoints: [resolve('main.ts')],
      bundle: true,
      platform: 'browser',
      charset: 'utf8',
      minify: true,
      format: 'iife',
      target: 'es2022',
      write: false,
      supported: { 'inline-script': true },
    }),
  ])
  const script = bundle.outputFiles[0].text.replaceAll('\r\n', '\n')
  if (/<\/script/i.test(script) || /<\/style/i.test(css)) throw Error('页面包含非预期结束标签')
  const csp = createHash('sha256').update(script).digest('base64')
  const xml = license.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const json = JSON.stringify(data).replaceAll('<', '\\u003c')
  const page = html
    .replace('__CODE__', csp)
    .replace('/* CSS */', () => css)
    .replace('<!-- NOTICE -->', () => xml)
    .replace('<!-- CLIENT -->', () => '<script>' + script + '</script>')
    .replace(
      '<!-- DATA -->',
      () => '<script type="application/json" id="catalogue">' + json + '</script>',
    )
  return { data, page }
}
