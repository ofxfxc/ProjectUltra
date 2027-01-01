/** @file 从一组已校验的路线导出空白语言表，或按已填语言表生成独立路线。无需启动游戏。 */
import { parseArgs } from 'node:util'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { attachmentOptions, routesFor } from './tour/attachments.mjs'
import { translationTemplate } from './tour/translation.ts'
const help =
  'npm run tour:translate -- (--route=route.json ... | --stitch) [--translation=table.json] [--out=dist]'
async function run() {
  const { route, stitch, translation } = attachmentOptions
  const { values: v } = parseArgs({
    options: {
      route,
      stitch,
      translation,
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(help)
  if (!v.out || !(v.route.length || v.stitch)) throw Error(help)
  const plans = await routesFor(v.route, v.stitch, v.translation)
  await mkdir(v.out, { recursive: true, mode: 0o700 })
  const dir = await mkdtemp(join(v.out, 'translation-'))
  async function save(name, data) {
    const path = join(dir, name + '.json')
    await writeFile(path, JSON.stringify(data, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    console.log(path)
  }
  if (!v.translation) await save('template', translationTemplate(plans))
  else for (const [i, plan] of plans.entries()) await save(String(i + 1).padStart(2, '0'), plan)
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
