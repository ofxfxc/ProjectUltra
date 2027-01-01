/** @file 单独生成发行样作，供作者在更改绑定的路线或发布前进行对照。 */
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { createKit } from './maker/kit.mjs'
import { renderExample } from './maker/examples.mjs'
import { works } from './maker/works.mjs'
const { values: v } = parseArgs({
  options: {
    name: { type: 'string', default: 'AStitchShort' },
    out: { type: 'string', default: 'dist' },
    help: { type: 'boolean', short: 'h' },
  },
})
const sample = works.find((s) => s.title === v.name)
if (v.help || !sample || !v.out) {
  console.log(
    'npm run example -- [--name=AStitchShort] [--out=dist]\n' + works.map((s) => s.title).join(' · '),
  )
  if (!v.help) process.exitCode = 1
} else {
  const { page } = renderExample(sample, await createKit())
  await mkdir(v.out, { recursive: true })
  const file = join(await mkdtemp(join(v.out, 'example-')), sample.title + '.html')
  await writeFile(file, page, { flag: 'wx' })
  console.log(createHash('sha256').update(page).digest('hex') + '  ' + file)
}
