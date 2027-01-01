/** @file 商店与库图片单独构建，不进入引擎或离线游戏。 */
import { parseArgs } from 'node:util'
import { join, resolve } from 'node:path'
import { openChrome } from './chrome.mjs'
import { plates } from './artwork/plates.ts'
import { publishArtwork } from './artwork/output.mjs'

const info = [
  'npm run artwork -- (--example=AStitchShort | --entry=art.ts) [--only=small ...] [--out=dist]',
  '画笔会被执行。请只使用自己编写或信任的本地模块。发布前核对权属和平台要求。',
  ...Object.entries(plates).map(
    ([id, p]) => '  ' + id + ' · ' + p.surface + ' · ' + p.width + ' × ' + p.height,
  ),
].join('\n')
async function main() {
  const { values: v } = parseArgs({
    options: {
      entry: { type: 'string' },
      example: { type: 'string' },
      only: { type: 'string', multiple: true },
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(info)
  if (
    !v.out ||
    (v.entry !== undefined) === (v.example !== undefined) ||
    v.entry === '' ||
    (v.example !== undefined && v.example !== 'AStitchShort') ||
    v.only?.some((id) => !Object.hasOwn(plates, id))
  )
    throw Error(info)
  const browser = await openChrome()
  try {
    const { dir, rows } = await publishArtwork(
      browser,
      resolve(v.entry ?? 'tools/artwork/stitch/index.ts'),
      v.only,
      v.out,
    )
    console.log(join(dir, 'index.html') + ' · ' + rows.length + ' 张')
  } finally {
    await browser.close()
  }
}
main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
