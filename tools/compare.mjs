/** @file 以同一组试玩输入对照两份可信导出。所有记录均写入新建目录。 */
import { parseArgs } from 'node:util'
import { openChrome } from './chrome.mjs'
import { attachments, attachmentOptions } from './tour/attachments.mjs'
import { compare } from './tour/compare/build.mjs'
const help =
  'npm run tour:compare -- --before=old.html --after=new.html (--route=old.json ... | --stitch) [--translation=table.json] [--out=dist]\n请只运行自己制作或完全信任的本地玩家网页。退出码 0 全部相同，2 有差异，1 未能完成。'
async function main() {
  const { values: v } = parseArgs({
    options: {
      before: attachmentOptions.html,
      after: attachmentOptions.html,
      route: attachmentOptions.route,
      stitch: attachmentOptions.stitch,
      translation: attachmentOptions.translation,
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(help)
  if (!v.before || !v.after || !v.out || !(v.stitch || v.route.length)) throw Error(help)
  const { game: old, routes } = await attachments({ ...v, html: v.before })
  const { game: next } = await attachments({ html: v.after })
  const browser = await openChrome()
  try {
    const { dir, match } = await compare(
      browser,
      old,
      next,
      routes,
      v.out,
      ({ id, side, index, frame, result }) => {
        if (!result) console.log(id, side, '· ' + index + ' / ' + frame + 'f')
        else
          console.log(
            id,
            result.status,
            result.frames.join(' → ') +
              'f · ' +
              result.shots.filter((s) => s.change?.pixels).length +
              ' 对画面有像素变化',
          )
      },
    )
    console.log(dir + '/index.html')
    if (!match) process.exitCode = 2
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
