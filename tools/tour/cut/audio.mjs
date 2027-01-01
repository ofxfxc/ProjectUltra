/** @file 一帧 800 个双声道 16 位样本。每段两端各做至多 20 ms 的线性淡变，不增减时长。 */
import { open } from 'node:fs/promises'

const perFrame = 800
export const frameBytes = perFrame * 4

/** @brief 首尾落到零电平，避免硬切时跳变。重用同一段时不改变原始声音。 */
export function taper(pcm, offset, frames) {
  const out = Buffer.from(pcm)
  const samples = frames * perFrame,
    fade = Math.min(960, Math.floor((samples - 1) / 2))
  for (let j = 0; j < out.length / 4; j++) {
    const i = offset * perFrame + j,
      gain = Math.min(i, samples - 1 - i, fade) / fade
    if (gain !== 1)
      for (const n of [4 * j, 4 * j + 2]) out.writeInt16LE(Math.round(out.readInt16LE(n) * gain), n)
  }
  return out
}

/** @brief read 使用与离线音频设备相同的零基偏移。每批最多四秒。 */
export async function soundtrack(file, spans, read) {
  const handle = await open(file, 'wx', 0o600)
  try {
    for (const { from, to } of spans) {
      const frames = to - from + 1
      for (let i = 0; i < frames; i += 240) {
        const count = Math.min(240, frames - i),
          raw = await read(from - 1 + i, count)
        if (raw.length !== count * frameBytes) throw Error('短片音频长度不符')
        await handle.writeFile(taper(raw, i, frames))
      }
    }
  } finally {
    await handle.close()
  }
}
