/** @file 操作已知来源的本地玩家文件，按路线留下实机记录。 */
import { parseArgs } from 'node:util'
import { readFile, stat } from 'node:fs/promises'
import { openChrome } from './chrome.mjs'
import { readCut } from './tour/cut/sequence.ts'
import { readTour } from './tour/plan.ts'
import { exceeded, limitUs, ms } from './tour/timings/stats.ts'
import { checkStills, parseShotScale } from './tour/stills.mjs'
import { readAlbum } from './tour/evidence.mjs'
import { record } from './tour/output.mjs'

const info =
  'npm run tour -- --html=game.html (--route=steps.json | --reference=album [--route=steps.json]) [--out=dist] [--movie | --cut=edit.json | --words] [--shot-scale=2|3|4] [(--profile | --pace) [--peaks=数量] [--limit-p95=毫秒]]\n请只运行自己制作或完全信任的本地玩家网页。'
async function load(file, max) {
  const meta = await stat(file)
  if (!meta.isFile() || meta.size > max) throw new Error('不是文件或文件过大 · ' + file)
  return readFile(file)
}
async function main() {
  const { values: v } = parseArgs({
    options: {
      route: { type: 'string' },
      reference: { type: 'string' },
      html: { type: 'string' },
      out: { type: 'string', default: 'dist' },
      words: { type: 'boolean' },
      movie: { type: 'boolean' },
      cut: { type: 'string' },
      'shot-scale': { type: 'string' },
      profile: { type: 'boolean' },
      pace: { type: 'boolean' },
      peaks: { type: 'string' },
      'limit-p95': { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return console.log(info)
  if ((!v.route && !v.reference) || v.route === '' || v.reference === '' || !v.html || !v.out)
    throw new Error(info)
  const limit = limitUs(v['limit-p95'])
  if (v.peaks !== undefined && !/^(?:[1-9]|1\d|2[0-4])$/.test(v.peaks))
    throw Error('--peaks 需要 1 至 24 的整数')
  const profile = v.pace || v.profile || v.peaks !== undefined || limit !== undefined
  const shotScale = parseShotScale(v['shot-scale'])
  if (v.words && (profile || v.movie || v.cut !== undefined))
    throw new Error('文字核对需要独立于录像和性能采样')
  if (v.movie && v.cut !== undefined) throw Error('请分两次运行完整录像与短片剪辑')
  if ((v.movie || v.cut !== undefined) && profile) throw Error('请分两次运行录像与性能采样')
  const reference = v.reference ? await readAlbum(v.reference) : undefined
  const plan = v.route
    ? readTour(JSON.parse((await load(v.route, 4 * 1024 ** 2)).toString('utf8').replace(/^\uFEFF/, '')))
    : reference.plan
  checkStills(shotScale, plan, profile)
  const cut =
    v.cut === undefined
      ? undefined
      : readCut(JSON.parse((await load(v.cut, 1024 ** 2)).toString('utf8').replace(/^\uFEFF/, '')), plan)
  const html = await load(v.html, 64 * 1024 ** 2)
  const browser = await openChrome()
  try {
    const { dir, run, summary, stills, intervals, trailer, words } = await record(
      browser,
      html,
      plan,
      v.out,
      {
        reference,
        words: v.words,
        movie: v.movie,
        cut,
        shotScale,
        profile,
        pace: v.pace,
        limitUs: limit,
        peaks: v.peaks === undefined ? undefined : Number(v.peaks),
        progress({ index, step, to }) {
          if (step.chapter)
            console.log(index + ' / ' + plan.steps.length + ' · ' + step.chapter + ' · ' + to + 'f')
        },
      },
    )
    console.log(dir + '/index.html')
    if (reference && !run.error) console.log(dir + '/reference.json')
    if (profile) {
      console.log(dir + '/timings.html')
      if (summary)
        console.log(
          '帧回调 · p50 ' +
            ms(summary.p50Us) +
            ' · p95 ' +
            ms(summary.p95Us) +
            ' · p99 ' +
            ms(summary.p99Us) +
            ' · > 16⅔ ms ' +
            summary.over +
            ' / ' +
            summary.count,
        )
    }
    if (intervals) {
      for (const [label, row] of [
        ['全程刷新间隔', intervals.all],
        ['批内刷新间隔', intervals.inside],
        ['跨批刷新间隔', intervals.cross],
      ]) {
        console.log(
          label +
            ' · ' +
            (row
              ? (row.averageHz ?? '—') +
                ' Hz · p95 ' +
                ms(row.p95Us) +
                ' · 峰值 ' +
                ms(row.maxUs) +
                ' · > 25 ms ' +
                row.slow.length +
                ' / ' +
                row.count
              : '无样本'),
        )
      }
    }
    if (run.error) throw new Error(run.error)
    if (words)
      console.log(
        dir + '/words.html · ' + words.calls + ' 次文字绘制 · ' + words.records + ' 条核对记录',
      )
    if (trailer) console.log(dir + '/trailer.mp4 · ' + trailer.frames + ' 帧')
    if (trailer?.poster) console.log(dir + '/poster.png · 短片第 ' + trailer.poster.frame + ' 帧')
    if (shotScale) console.log(dir + '/stills-' + shotScale + 'x/ · ' + run.shots.length + ' 张')
    if (stills?.diverged) throw Error('峰值重演未完成或与原记录不符，已保留首轮报告，未保存重演图')
    if (v.peaks) console.log('峰值重演图 · ' + stills.shots.length)
    if (exceeded(summary, limit)) throw Error('整条路线 p95 超过 ' + ms(limit))
    console.log(
      plan.title +
        ' · ' +
        run.frame +
        ' 帧 · ' +
        run.shots.length +
        ' 张原图 · ' +
        run.changes.length +
        ' 次状态记录',
    )
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
