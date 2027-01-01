/** @file 生成本地报告，样本只作数据使用，脚本仅允许工具自己的一个固定摘要。 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { digest } from '../runner.mjs'
import { identity, sheet, traceOf } from './trace.ts'

const file = (name) => fileURLToPath(new URL('./' + name, import.meta.url))
let compiled
async function template() {
  const [bundle, html, style] = await Promise.all([
    build({
      entryPoints: [file('view.ts')],
      bundle: true,
      write: false,
      target: 'es2022',
      minify: true,
      platform: 'browser',
      format: 'iife',
      supported: { 'inline-script': true },
    }),
    readFile(file('page.html'), 'utf8'),
    readFile(file('style.css'), 'utf8'),
  ])
  const code = bundle.outputFiles[0].text
  if (/<\/script/i.test(code)) throw Error('Unexpected closing tag')
  const sum = createHash('sha256').update(code).digest('base64')
  return html
    .replace('SCRIPT_HASH', () => sum)
    .replace('/* STYLE */', () => style)
    .replace('<!-- ENTRY -->', () => '<script>' + code + '</script>')
}
/** @brief 即使中途停止也保留已有测量和停止位置。 */
export async function report(run, values, limit, add, stills, cadence) {
  // 旧版报告只核对轨迹摘要。加前缀可防止其误接纳带有真实刷新等待的记录。
  const hash = digest((cadence ? 'raf/1\n' : '') + identity(run))
  const data = traceOf(run, values, hash, limit, cadence)
  if (stills.diverged) data.diverged = true
  data.shots.push(...stills.shots)
  data.shots.sort((a, b) => a.frame - b.frame)
  const json = JSON.stringify(data)
  const source = await (compiled ??= template())
  await add('timings.json', json + '\n')
  await add('frames.csv', sheet(data))
  await add(
    'timings.html',
    source.replace(
      '<!-- DATA -->',
      () =>
        '<script type="application/json" id="trace">' + json.replaceAll('<', '\\u003c') + '</script>',
    ),
  )
  return data.summary
}
