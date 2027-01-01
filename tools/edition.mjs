/** @file 在命令行使用同一份作者底稿导出成品与内部核对包。 */
import { join } from 'node:path'
import { works } from './maker/works.mjs'
import { createKit } from './maker/kit.mjs'
import { choose, edition, options, saveEdition } from './maker/edition.mjs'

try {
  const v = options(process.argv.slice(2))
  if (v.help) {
    console.log(
      [
        'npm run export:game -- (--draft=game.json | --example=AStitchShort) [--out=dist]',
        '[--plugin=trusted.mjs ...] [--expect=网页ZIP的SHA256]',
        '按顺序嵌入你有权分发且已检查的插件。导出时只读取文件，打开游戏时运行。',
        '审核后交付 Upload 中的单个 ZIP。保管好内部核对记录，不要上传整个目录。',
        ...works.map((e) => '  ' + e.title),
      ].join('\n'),
    )
  } else {
    const selection = await choose(v)
    const result = await edition(selection, await createKit(), v.expect)
    const dir = await saveEdition(v.out, result)
    console.log('本机试玩 ' + join(dir, 'Play', 'index.html'))
    console.log('内部核对 ' + join(dir, 'Internal', 'Review.html'))
    console.log('候选网页包 ' + join(dir, 'Upload', result.receipt.web.path))
    console.log('SHA-256 ' + result.receipt.web.sha256)
    console.log(
      '未填署名的图集与时间轴 ' + result.uncredited + ' · 另查商标、上游许可、插件和发行要求。',
    )
    console.log('导出完成，未上传文件。')
  }
} catch (error) {
  console.error('导出失败 · ' + error.message)
  process.exitCode = 1
}
