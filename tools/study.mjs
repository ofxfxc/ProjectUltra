/** @file 从多次实测中比较两版的耗时，不执行作品。 */
import { parseArgs } from 'node:util'
import { join } from 'node:path'
import { collect, writeStudy } from './tour/study/build.mjs'
const paths = { type: 'string', multiple: true }
const help = 'npm run tour:study -- --before=old --after=new [--before=old2 --after=new2] [--out=dist]'
try {
  const { values: v } = parseArgs({
    options: {
      before: paths,
      after: paths,
      out: { type: 'string', default: 'dist' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help)
    console.log(help + '\n输入 timings.json、测量目录或一组测量的上级目录。相同路线的前后次数应相等。')
  else {
    if (!v.before?.length || !v.after?.length) throw Error(help)
    const data = await collect(v.before, v.after)
    const folder = await writeStudy(v.out, data)
    console.log(
      data.routes.length +
        ' 条路线 · 每组 ' +
        data.routes.reduce((n, r) => n + r.before.length, 0) +
        ' 次测量',
    )
    console.log(join(folder, 'index.html'))
  }
} catch (error) {
  console.error('复测对照失败 · ' + error.message)
  process.exitCode = 1
}
