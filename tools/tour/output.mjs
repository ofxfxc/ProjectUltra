/** @file 为每次运行新建目录，保留已有的审阅记录。 */
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { walk, digest } from './runner.mjs'
import { album, tables } from './report.mjs'
const json = (data) => JSON.stringify(data, null, 2) + '\n'

/** @brief 接收已校验的路线，生成可复查的输入、结果、原图、变更表与相册。 */
export async function record(browser, html, plan, root, { progress, movie } = {}) {
  await mkdir(root, { recursive: true, mode: 0o700 })
  const dir = await mkdtemp(join(root, 'tour-'))
  const inventory = []
  const add = async (rel, bytes) => {
    await writeFile(join(dir, rel), bytes, { flag: 'wx', mode: 0o600 })
    inventory.push(digest(bytes) + '  ' + rel)
  }
  await mkdir(join(dir, 'screens'))
  const style = await readFile(new URL('./album.css', import.meta.url), 'utf8')
  try {
    const run = await walk(browser, html, plan, {
      progress,
      movie,
      onImage: (s, raw) => add('screens/' + s.file, raw),
    })
    const { index, events } = tables(run)
    await add('route.json', json({ ...plan, sha256: run.html }))
    await add('walk.json', json(run))
    await add('steps.csv', index)
    await add('changes.csv', events)
    await add('index.html', album(run, style))
    await add('SHA256SUMS', inventory.sort().join('\n') + '\n')
    return { dir, run }
  } catch (e) {
    throw new Error('· ' + dir + ' · ' + e.message, { cause: e })
  }
}
