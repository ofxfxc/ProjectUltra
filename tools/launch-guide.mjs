/** @file 构建独立的中文发行准备页。只写入本地文件。 */
import { parseArgs } from 'node:util'
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { launchGuide } from './launch/build.mjs'
const {
  values: { out, help, template },
} = parseArgs({
  options: {
    template: { type: 'string' },
    out: { type: 'string', default: 'dist' },
    help: { type: 'boolean', short: 'h' },
  },
})
if (help) console.log('npm run launch:guide -- [--out=dist] [--template=plan.json]')
else {
  if (!out) throw Error('请指定输出目录')
  let preset
  if (template !== undefined) {
    const file = await lstat(template)
    if (!file.isFile() || file.size === 0 || file.size > 512 * 1024)
      throw Error('请指定不超过 512 KiB 的计划 JSON 文件')
    preset = JSON.parse(new TextDecoder('utf8', { fatal: true }).decode(await readFile(template)))
  }
  const html = await launchGuide(preset),
    name = join(out, template ? 'launch-template.html' : 'launch-guide.html')
  await mkdir(out, { recursive: true })
  await writeFile(name, html)
  console.log(name + ' · ' + Buffer.byteLength(html) + ' bytes')
}
