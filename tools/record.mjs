/** @file 将录制工具打成独立 HTML。明确指定 --html 时才会随包提供游戏。 */
import { parseArgs } from 'node:util'
import { stat, readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { recorder } from './tour/desk.mjs'
const help = 'npm run recorder -- [--out=dist] [--html=game.html [--route=route.json ...]]'
async function load(path, max) {
  const file = await stat(path)
  if (!file.isFile() || file.size > max) throw Error(path + ' · 文件类型或大小不符合要求')
  return readFile(path)
}
async function main() {
  const { values: v } = parseArgs({
    options: {
      out: { type: 'string', default: 'dist' },
      html: { type: 'string' },
      route: { type: 'string', multiple: true, default: [] },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(help)
  if (!v.out || v.route.length > 24) throw Error(help)
  const game = v.html ? await load(v.html, 64 * 1024 ** 2) : undefined
  const routes = []
  for (const file of v.route)
    routes.push(JSON.parse((await load(file, 4 * 1024 ** 2)).toString('utf8').replace(/^\uFEFF/, '')))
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
