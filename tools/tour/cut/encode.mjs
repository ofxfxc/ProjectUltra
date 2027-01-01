/** @file 直接从原始游戏画面拼接预告片，不解码并再次压缩已有录像。 */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { join } from 'node:path'
import { soundtrack } from './audio.mjs'
import { extractPoster } from './poster.mjs'
import { locatePoster, resolveCut } from './sequence.ts'

const options = [
  '-nostdin',
  '-hide_banner',
  '-loglevel',
  'error',
  '-n',
  '-threads',
  '2',
  '-filter_threads',
  '1',
  '-f',
  'image2pipe',
  '-framerate',
  '60',
  '-c:v',
  'png',
  '-i',
  'pipe:0',
  '-f',
  's16le',
  '-ar',
  '48000',
  '-ac',
  '2',
  '-i',
  'sound.pcm',
  '-map',
  '0:v:0',
  '-map',
  '1:a:0',
  '-vf',
  'scale=1920:1080:flags=neighbor:out_color_matrix=bt709,format=yuv420p,setsar=1',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-threads',
  '2',
  '-profile:v',
  'high',
  '-level:v',
  '4.2',
  '-b:v',
  '7200k',
  '-minrate',
  '7200k',
  '-maxrate',
  '7200k',
  '-bufsize',
  '14400k',
  '-g',
  '120',
  '-x264-params',
  'nal-hrd=cbr:force-cfr=1',
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-c:a',
  'aac',
  '-b:a',
  '224k',
  '-movflags',
  '+faststart',
  'trailer.mp4',
]

async function picture(work, spans, read) {
  const proc = spawn('ffmpeg', options, { cwd: work, stdio: ['pipe', 'ignore', 'pipe'] })
  let issue = ''
  const note = (value) => {
    issue = (issue + String(value)).slice(-600)
  }
  proc.stderr.on('data', note)
  proc.stdin.on('error', note)
  proc.on('error', note)
  const closed = new Promise((resolve) => proc.once('close', resolve))
  try {
    for (const { from, to } of spans) {
      for (let i = from; i <= to; i++) {
        if (issue || !proc.stdin.writable) throw Error('短片编码失败 · ' + issue)
        const bytes = await read(i)
        await new Promise((resolve, reject) =>
          proc.stdin.write(bytes, (err) => (err ? reject(err) : resolve())),
        )
      }
    }
    proc.stdin.end()
    if ((await closed) !== 0) throw Error('短片编码失败 · ' + issue)
  } finally {
    if (proc.exitCode === null && proc.signalCode === null) {
      proc.stdin.destroy()
      proc.kill()
    }
    await closed
  }
}

/** @brief 只接受录制设备交付的帧和声音，命令参数与输入文件名均为工具内部常量。 */
export async function assemble(work, run, cut, readImage, readSound) {
  const spans = resolveCut(cut, run.steps)
  const pick = locatePoster(cut, spans, run.shots)
  await soundtrack(join(work, 'sound.pcm'), spans, readSound)
  await picture(work, spans, readImage)
  const poster = pick ? await extractPoster(work, pick) : undefined
  const hash = createHash('sha256')
  for await (const data of createReadStream(join(work, 'trailer.mp4'))) hash.update(data)
  return {
    format: 'ultra.trailer/1',
    locale: run.locale,
    html: run.html,
    file: 'trailer.mp4',
    sha256: hash.digest('hex'),
    width: 1920,
    height: 1080,
    fps: 60,
    rate: 48000,
    frames: spans.at(-1).last,
    ...(poster && { poster }),
    spans,
  }
}
