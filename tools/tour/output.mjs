/** @file 为每次运行新建目录，保留已有的审阅记录。 */
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { referenceCheck } from './reference.ts'
import { WordJournal, wordSheet } from './words/journal.ts'
import { walk, digest } from './runner.mjs'
import { checkStills, makeStills } from './stills.mjs'
import { captureCut } from './cut/capture.mjs'
import { readCut } from './cut/sequence.ts'
import { encode } from './movie.mjs'
import { album, tables } from './report.ts'
const json = (data) => JSON.stringify(data, null, 2) + '\n'

/** @brief 接收已校验的路线，生成可复查的输入、结果、原图、变更表与相册。 */
export async function record(
  browser,
  html,
  plan,
  root,
  {
    progress,
    movie: film = false,
    profile = false,
    pace = false,
    peaks,
    limitUs,
    shotScale,
    cut,
    words: collect = false,
    reference,
  } = {},
) {
  if (peaks !== undefined && (!Number.isInteger(peaks) || peaks < 1 || peaks > 24))
    throw Error('--peaks 需要 1 至 24 的整数')
  const cadence = pace ? { gapUs: [], boundaries: [] } : undefined
  const timings = pace || profile || peaks || limitUs !== undefined ? [] : undefined
  if (collect && (film || cut !== undefined || timings))
    throw new Error('文字核对需要独立于录像和性能采样')
  const words = collect ? new WordJournal() : undefined
  checkStills(shotScale, plan, timings)
  if (film && cut !== undefined) throw Error('请分两次运行完整录像与短片剪辑')
  const edit = cut === undefined ? undefined : readCut(cut, plan)
  if (timings && (film || edit)) throw Error('请分两次运行录像与性能采样')
  const proof = reference && referenceCheck(reference, plan, digest(html))
  await mkdir(root, { recursive: true, mode: 0o700 })
  const dir = await mkdtemp(join(root, 'tour-'))
  const prints = makeStills(dir, shotScale)
  const inventory = []
  const add = async (rel, bytes) => {
    await writeFile(join(dir, rel), bytes, { flag: 'wx', mode: 0o600 })
    inventory.push(digest(bytes) + '  ' + rel)
  }
  await mkdir(join(dir, 'screens'))
  const style = await readFile(new URL('./album.css', import.meta.url), 'utf8')
  const movie = film ? await encode(dir, plan) : edit ? await captureCut(dir, plan, edit) : undefined
  try {
    const run = await walk(browser, html, plan, {
      progress,
      proof,
      words,
      movie,
      timings,
      cadence,
      shotScale,
      async onImage(s, raw, large) {
        await add('screens/' + s.file, raw)
        if (large) await prints.put(s, large, digest(large))
      },
    })
    if (proof && !run.error) await add('reference.json', json(proof.report(run)))
    if (run.movie) inventory.push(run.movie.sha256 + '  play.mp4')
    const trailer = movie?.trailer
    if (edit) await add('cut.json', json(edit))
    if (trailer) {
      inventory.push(trailer.sha256 + '  ' + trailer.file)
      if (trailer.poster) inventory.push(trailer.poster.sha256 + '  ' + trailer.poster.file)
      await add('trailer.json', json(trailer))
    }
    const transcript = run.error ? undefined : words?.report(run)
    if (transcript) {
      const { wordsPage } = await import('./words/build.mjs')
      await add('words.html', await wordsPage(transcript, run))
      await add('words.json', json(transcript))
      await add('words.csv', wordSheet(transcript))
    }
    const { index, events } = tables(run)
    await add('route.json', json({ ...plan, sha256: run.html }))
    await add('walk.json', json(run))
    await add('steps.csv', index)
    await add('changes.csv', events)
    let summary, stills, intervals
    if (timings) {
      const { report } = await import('./timings/build.mjs')
      const { illustrate } = await import('./timings/stills.mjs')
      stills = await illustrate(browser, html, plan, run, timings, peaks, add)
      summary = await report(run, timings, limitUs, add, stills, cadence)
      if (cadence) {
        const { cadenceStats } = await import('./timings/cadence.ts')
        intervals = cadenceStats(cadence)
      }
    }
    await add('index.html', album(run, style, run.locale, !!timings, trailer, !!transcript))
    await prints?.publish(run, inventory, add)
    await add('SHA256SUMS', inventory.sort().join('\n') + '\n')
    return {
      dir,
      run,
      ...(transcript && { words: { calls: transcript.calls, records: transcript.records.length } }),
      ...(trailer && { trailer }),
      ...(timings && { summary, stills }),
      ...(intervals && { intervals }),
    }
  } catch (e) {
    throw new Error('· ' + dir + ' · ' + e.message, { cause: e })
  } finally {
    await Promise.all([movie?.dispose(), prints?.dispose()])
  }
}
