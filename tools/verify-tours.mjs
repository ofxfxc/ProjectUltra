/** @file 按传入的顺序逐条核对可信的本机网页。 */
import { parseArgs } from 'node:util'
import { openChrome } from './chrome.mjs'
import { attachments, attachmentOptions } from './tour/attachments.mjs'
import { verify } from './tour/verify/build.mjs'
const help =
  'npm run tour:verify -- --html=game.html (--route=input.json ... | --stitch) [--translation=table.json] [--words | --movie] [--timeline] [--out=dist]\n请只运行自己制作或完全信任的本地玩家网页。退出码 0 全部运行完毕，2 有路线中止，1 未能完成整组核对。'

async function main() {
  const { values: v } = parseArgs({
    options: {
      ...attachmentOptions,
      words: { type: 'boolean' },
      movie: { type: 'boolean' },
      timeline: { type: 'boolean' },
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(help)
  if (!v.html || !(v.route.length || v.stitch) || !v.out || (v.words && v.movie)) throw Error(help)
  const { game, routes } = await attachments(v)
  const browser = await openChrome()
  try {
    const { dir, failed } = await verify(browser, game, routes, v.out, {
      movie: v.movie,
      timeline: v.timeline,
      words: v.words,
      notify({ id, index, frame, route: r }) {
        if (r)
          console.log(
            id,
            r.status,
            r.frames + 'f · ' + r.passed + '/' + r.checks + ' 条件步骤 · ' + r.shots.length + ' 张截图',
          )
        else console.log(id, '· ' + index + ' / ' + frame + 'f')
      },
    })
    console.log(dir + '/index.html')
    if (failed) process.exitCode = 2
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
