/** @file 为发行工具生成单独的、可校验的本地 ZIP。只有明示的作品和路线才会随包提供。 */
import { parseArgs } from 'node:util'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { attachmentOptions, attachments } from './tour/attachments.mjs'
import { companions } from './companion/pack.mjs'
const { values: v } = parseArgs({
  options: {
    out: { type: 'string', default: 'dist' },
    ...attachmentOptions,
    help: { type: 'boolean', short: 'h' },
  },
})
if (v.help)
  console.log(
    'npm run tools:pack -- [--out=dist] [--html=game.html [--stitch | --route=route.json ...] [--translation=table.json]]',
  )
else {
  if (!v.out) throw Error('请指定输出目录')
  const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  const options = await attachments(v)
  const { bytes, files } = await companions(version, options)
  const suffix = options.game ? '-Demo' : ''
  const path = join(v.out, 'ProjectUltra-Tools-' + version + suffix + '.zip')
  await mkdir(v.out, { recursive: true })
  await writeFile(path, bytes)
  console.log(path + ' · ' + files.size + ' files · ' + bytes.length + ' bytes')
  if (options.game)
    console.log(
      '包含玩家网页及 ' +
        options.routes.length +
        ' 条输入。分发前请核实素材、随附脚本的权利和记录内容。',
    )
}
