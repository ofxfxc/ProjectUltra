/** @file 可选的本机录像。PNG 走标准输入，避免为长路线留下数万张临时图片。 */
import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createReadStream } from 'node:fs'
import { createHash } from 'node:crypto'
import { mkdtemp, rm, open, writeFile, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { duration } from './plan.ts'
import { installMixer } from './mixer.ts'

const ffmpeg = promisify(execFile)
const cmd = ['-nostdin', '-hide_banner', '-loglevel', 'error', '-n']
const quoted = (text) => text.replace(/[\\#;=]/g, (c) => '\\' + c)
/** @brief 章节从实际执行到的帧计算，等待条件提前完成也能定位。 */
export function chapters(run) {
  const list = run.steps
    .filter((r) => r.step.chapter)
    .map((r) => ({ start: r.from - 1, title: r.step.chapter }))
  if (list.length && list[0].start > 0) list.unshift({ start: 0, title: run.title })
  return (
    [
      ';FFMETADATA1',
      'title=' + quoted(run.title),
      ...list.flatMap(({ start, title }, i) => [
        '[CHAPTER]',
        'TIMEBASE=1/60',
        'START=' + start,
        'END=' + (list[i + 1]?.start ?? run.frame),
        'title=' + quoted(title),
      ]),
    ].join('\n') + '\n'
  )
}
async function audio(page, path, total) {
  await page.evaluate(() => window.tourMixer.finish())
  const file = await open(path, 'wx', 0o600)
  try {
    for (let i = 0; i < total; i += 240) {
      const n = Math.min(240, total - i)
      const chunk = await page.evaluate(([from, count]) => window.tourMixer.sample(from, count), [i, n])
      const data = Buffer.from(chunk, 'base64')
      if (data.length !== n * 3200) throw new Error('录音长度不符')
      await file.writeFile(data)
    }
  } finally {
    await file.close()
  }
}

/** @brief 在启动浏览器录制之前先核实本机有 FFmpeg。 */
export async function checkEncoder() {
  try {
    await ffmpeg('ffmpeg', ['-version'])
  } catch {
    throw new Error('录像需要本机 ffmpeg（libx264 与 AAC）。去掉 --movie 或 --cut 可只生成图册。')
  }
}

/** @brief 仅 --movie 启用。编码器或断言失败后不发布半成品。 */
export async function encode(dir, plan) {
  await checkEncoder()
  const work = await mkdtemp(join(dir, '.capture-'))
  const video = join(work, 'raw.mp4'),
    sound = join(work, 'audio.pcm'),
    meta = join(work, 'chapters.txt')
  const mp4 = join(work, 'play.mp4')
  const proc = spawn(
    'ffmpeg',
    [
      ...cmd,
      '-threads',
      '2',
      '-f',
      'image2pipe',
      '-framerate',
      '60',
      '-c:v',
      'png',
      '-i',
      'pipe:0',
      '-vf',
      'scale=1536:864:flags=neighbor:out_color_matrix=bt709,format=yuv420p',
      '-c:v',
      'libx264',
      '-crf',
      '14',
      '-threads',
      '3',
      '-preset',
      'veryfast',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      video,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] },
  )
  let issue = '',
    last,
    frames = 0
  const note = (value) => {
    issue = (issue + String(value)).slice(-600)
  }
  proc.stdin.on('error', note)
  proc.stderr.on('data', note)
  const closed = new Promise((resolve) => {
    proc.on('error', note)
    proc.once('close', (code) => resolve(code))
  })
  const cap = plan.steps.reduce((n, s) => n + duration(s), 0)
  return {
    async setup(page) {
      await page.addInitScript(installMixer, cap)
    },
    async push(png) {
      if (png) last = png
      if (!last || issue || !proc.stdin.writable) throw new Error('不能写入录像 · ' + issue)
      await new Promise((resolve, reject) =>
        proc.stdin.write(last, (err) => (err ? reject(err) : resolve())),
      )
      frames++
    },
    async finish(page, run) {
      proc.stdin.end()
      if (frames !== run.frame || (await closed) !== 0) throw new Error('画面编码失败 · ' + issue)
      await audio(page, sound, run.frame)
      await writeFile(meta, chapters(run), { flag: 'wx' })
      await ffmpeg('ffmpeg', [
        ...cmd,
        '-i',
        video,
        '-f',
        's16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        sound,
        '-f',
        'ffmetadata',
        '-i',
        meta,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-map_metadata',
        '2',
        '-map_chapters',
        '2',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '224k',
        '-movflags',
        '+faststart',
        mp4,
      ])
      const hash = createHash('sha256')
      for await (const bytes of createReadStream(mp4)) hash.update(bytes)
      await rename(mp4, join(dir, 'play.mp4'))
      run.movie = { file: 'play.mp4', sha256: hash.digest('hex'), frames, fps: 60, rate: 48000 }
    },
    async dispose() {
      if (proc.exitCode === null && proc.signalCode === null) {
        proc.stdin.destroy()
        proc.kill()
      }
      await closed
      await rm(work, { recursive: true, force: true })
    },
  }
}
