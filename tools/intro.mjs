/** @file 为本地试玩与分享生成同一版本的示例及编辑器，不依赖已发布的附件。 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { makerPage } from './maker.mjs'
import { createKit } from './maker/kit.mjs'
import { renderExample } from './maker/examples.mjs'
import { works } from './maker/works.mjs'
import { introPage } from './intro/build.mjs'

/** @brief 本地生成和浏览器验证共用正式示例。可以指定待测试的编辑器版本。 */
export async function preview(maker) {
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  const kit = await createKit()
  const sample = works.find((w) => w.key === 'stitch')
  if (!sample) throw Error('找不到示例《少了一寸的影子》')
  const { page: game } = renderExample(sample, kit)
  const html = await introPage(version, game, maker ?? (await makerPage(kit)))
  return { version, game, html }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { version, html } = await preview()
  await mkdir('dist', { recursive: true })
  const file = 'dist/ProjectUltra-v' + version + '-Intro.html'
  await writeFile(file, html)
  console.log(file, Buffer.byteLength(html), 'bytes')
}
