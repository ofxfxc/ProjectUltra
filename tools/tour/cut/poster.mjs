/** @file 从成片本身解码指定帧作视频海报。按帧计数，不使用近似时间或前一个关键帧。 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { maxFrames } from '../plan.ts'

/** @brief 文件名和滤镜固定，唯一可变值为已验证的整数帧号。 */
export async function extractPoster(work, pick) {
  if (!Number.isSafeInteger(pick.frame) || pick.frame < 1 || pick.frame > maxFrames)
    throw Error('海报帧号无效')
  const file = 'poster.png'
  await promisify(execFile)(
    'ffmpeg',
    [
      '-nostdin',
      '-hide_banner',
      '-loglevel',
      'error',
      '-n',
      '-threads',
      '2',
      '-filter_threads',
      '1',
      '-i',
      'trailer.mp4',
      '-an',
      '-vf',
      'select=eq(n\\,' + (pick.frame - 1) + ')',
      '-frames:v',
      '1',
      '-threads',
      '1',
      file,
    ],
    { cwd: work },
  )
  const bytes = await readFile(join(work, file))
  if (bytes.length < 32 || bytes.readUInt32BE(16) !== 1920 || bytes.readUInt32BE(20) !== 1080)
    throw Error('视频海报尺寸不符')
  return { ...pick, file, sha256: createHash('sha256').update(bytes).digest('hex') }
}
