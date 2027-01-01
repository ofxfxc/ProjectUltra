/** @file 按输入顺序跑一次，按剪辑顺序再读画面。未选中的步骤仍模拟声音与状态。 */
import { mkdtemp, open, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { checkEncoder } from '../movie.mjs'
import { duration } from '../plan.ts'
import { installMixer } from '../mixer.ts'
import { selectedSteps } from './sequence.ts'
import { assemble } from './encode.mjs'

/** @brief 写入者总是顺序追加，读取者可按任意顺序重用原始 PNG。只在内存保留上一帧与偏移表。 */
export async function framesFile(path) {
  const file = await open(path, 'wx+', 0o600)
  const table = []
  let offset = 0,
    previous,
    last,
    index = 0
  return {
    async write(bytes, inUse) {
      index++
      if (bytes) {
        previous = bytes
        last = undefined
      }
      if (!inUse) return
      if (!previous) throw Error('缺少前一帧画面')
      if (!last) {
        await file.writeFile(previous)
        last = { offset, length: previous.length }
        offset += last.length
      }
      table[index] = last
    },
    async read(i) {
      const ref = table[i]
      if (!ref) throw Error('缺少选中的画面 · ' + i)
      const bytes = Buffer.alloc(ref.length)
      for (let at = 0; at < bytes.length; ) {
        const block = await file.read(bytes, at, bytes.length - at, ref.offset + at)
        if (!block.bytesRead) throw Error('短片的临时文件被截断')
        at += block.bytesRead
      }
      return bytes
    },
    close: () => file.close(),
  }
}

/** @brief 断言失败不会写出 MP4。离线混音使用与完整录像相同的采样率和游戏声音。 */
export async function captureCut(dir, plan, cut) {
  await checkEncoder()
  const work = await mkdtemp(join(dir, '.cut-'))
  const selected = selectedSteps(cut, plan.steps.length)
  const cap = plan.steps.reduce((n, s) => n + duration(s), 0)
  let frames,
    active = false,
    info
  return {
    async setup(page) {
      frames = await framesFile(join(work, 'frames.bin'))
      await page.addInitScript(installMixer, cap)
    },
    begin(index) {
      active = selected[index] > 0
    },
    push(bytes) {
      return frames.write(bytes, active)
    },
    async finish(page, run) {
      await page.evaluate(() => window.tourMixer.finish())
      const sound = async (from, count) =>
        Buffer.from(
          await page.evaluate(([i, n]) => window.tourMixer.sample(i, n), [from, count]),
          'base64',
        )
      info = await assemble(work, run, cut, frames.read, sound)
      if (info.poster) await rename(join(work, info.poster.file), join(dir, info.poster.file))
      await rename(join(work, info.file), join(dir, info.file))
    },
    get trailer() {
      return info
    },
    async dispose() {
      try {
        await frames?.close()
      } finally {
        await rm(work, { recursive: true, force: true })
      }
    },
  }
}
