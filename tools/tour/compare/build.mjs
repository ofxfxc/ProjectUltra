/** @file 只对由作者明确提供的网页运行回归测试。旧版先按原有摘要核实，候选路线与原录制分开保存。 */
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { digest } from '../runner.mjs'
import { lockRoutes } from '../attachments.mjs'
import { record } from '../output.mjs'
import { compareWalks, sheet } from './report.ts'
import { paintChanges } from './pixels.mjs'
let compiled

async function compile() {
  const source = (name) => new URL('./' + name, import.meta.url)
  const [html, style, bundle] = await Promise.all([
    readFile(source('index.html'), 'utf8'),
    readFile(source('page.css'), 'utf8'),
    build({
      entryPoints: [fileURLToPath(source('view.ts'))],
      bundle: true,
      format: 'iife',
      charset: 'utf8',
      target: 'es2020',
      minify: true,
      write: false,
    }),
  ])
  const code = bundle.outputFiles[0].text
  if (/<\/script/i.test(code)) throw Error('对照页脚本包含结束标签')
  const hash = createHash('sha256').update(code).digest('base64')
  return html
    .replace('SCRIPT_HASH', () => hash)
    .replace('/* STYLE */', () => style)
    .replace('<!-- SCRIPT -->', () => '<script>' + code + '</script>')
}

/** @brief 不拼接标题到路径。独立的脚本只读数据，Markdown 和 HTML 片段均按文本显示。 */
export async function page(report) {
  const markup = await (compiled ??= compile())
  return markup.replace(
    '<!-- INPUT -->',
    () =>
      '<script type="application/json" id="data">' +
      JSON.stringify(report).replaceAll('<', '\\u003c') +
      '</script>',
  )
}

/** @brief 执行两份网页，逐步比较。即使断言失败也保存诊断，永不覆写作者的旧路线。 */
export async function compare(browser, old, next, raw, root, notify = () => {}) {
  const plans = lockRoutes(old, raw)
  if (!plans.length) throw Error('至少需要一条试玩路线')
  const after = digest(next)
  if (!next.length || next.length > 64 * 1024 ** 2) throw Error('候选玩家文件无效')
  await mkdir(root, { recursive: true, mode: 0o700 })
  const dir = await mkdtemp(join(root, 'compare-'))
  const report = {
    format: 'ultra.compare/1',
    before: digest(old),
    after,
    browser: browser.version(),
    comparisons: [],
  }
  const sums = []
  const add = async (file, bytes) => {
    await writeFile(join(dir, file), bytes, { flag: 'wx', mode: 0o600 })
    sums.push(digest(bytes) + '  ' + file)
  }
  try {
    for (const [index, plan] of plans.entries()) {
      const id = String(index + 1).padStart(2, '0'),
        path = join(dir, id)
      const play = async (side, html, input) => {
        const { dir: temp, run } = await record(browser, html, input, path, {
          progress: (entry) => {
            if (entry.step.chapter) notify({ id, side, index: entry.index, frame: entry.to })
          },
        })
        const dest = join(path, side)
        await rename(temp, dest)
        const checksum = await readFile(join(dest, 'SHA256SUMS'))
        const prefix = id + '/' + side + '/'
        sums.push(digest(checksum) + '  ' + prefix + 'SHA256SUMS')
        for (const line of checksum.toString().trimEnd().split('\n'))
          sums.push(line.replace('  ', '  ' + prefix))
        return run
      }
      const a = await play('before', old, plan)
      const b = await play('after', next, { ...plan, sha256: after })
      const result = await compareWalks(id, plan.steps.length, a, b, (photos) =>
        paintChanges(browser, join(path, 'before'), join(path, 'after'), photos, (file, bytes) =>
          add(id + '/' + file, bytes),
        ),
      )
      report.comparisons.push(result)
      notify({ id, result })
    }
    await add('report.json', JSON.stringify(report, null, 2) + '\n')
    await add('shots.csv', sheet(report))
    await add('index.html', await page(report))
    await writeFile(join(dir, 'SHA256SUMS'), sums.sort().join('\n') + '\n', { flag: 'wx', mode: 0o600 })
    return { dir, report, match: report.comparisons.every((r) => r.status === 'same') }
  } catch (e) {
    throw Error('对照未完成 · ' + dir + ' · ' + e.message, { cause: e })
  }
}
