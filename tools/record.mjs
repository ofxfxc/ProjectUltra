/** @file 将录制工具打成独立 HTML。明确指定 --html 时才会随包提供游戏。 */
import { parseArgs } from 'node:util'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { recorder } from './tour/desk.mjs'
import { attachments, attachmentOptions } from './tour/attachments.mjs'
const help =
  'npm run recorder -- [--out=dist] [--html=game.html [--stitch | --route=route.json ...] [--translation=table.json]]'
async function main() {
  const { values: v } = parseArgs({
    options: {
      out: { type: 'string', default: 'dist' },
      ...attachmentOptions,
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(help)
  if (!v.out) throw Error(help)
  const { game, routes } = await attachments(v)
  const text = await recorder({ game, routes })
  const path = join(v.out, game ? 'recorder-game.html' : 'recorder.html')
  await mkdir(v.out, { recursive: true })
  await writeFile(path, text)
  console.log(
    path +
      ' · ' +
      Buffer.byteLength(text) +
      ' bytes' +
      (game ? ' · 含玩家网页和 ' + routes.length + ' 条路线' : ''),
  )
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
