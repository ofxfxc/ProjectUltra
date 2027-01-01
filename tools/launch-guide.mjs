/** @file 构建独立的中文发行准备页。只写入本地文件。 */
import { parseArgs } from 'node:util'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { launchGuide } from './launch/build.mjs'
const {
  values: { out, help },
} = parseArgs({
  options: { out: { type: 'string', default: 'dist' }, help: { type: 'boolean', short: 'h' } },
})
if (help) console.log('npm run launch:guide -- [--out=dist]')
else {
  if (!out) throw Error('请指定输出目录')
  const html = await launchGuide(),
    name = join(out, 'launch-guide.html')
  await mkdir(out, { recursive: true })
  await writeFile(name, html)
  console.log(name + ' · ' + Buffer.byteLength(html) + ' bytes')
}
