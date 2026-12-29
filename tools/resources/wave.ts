/** @file 在无文件系统的环境中写入标准 PCM WAV。 */

/**
 * @brief 将末尾跨越循环点的延音叠加到开头。输入是一次完整排程，未包含下一轮的起音。
 * @param frames 一个完整循环的采样帧数。
 */
export function foldTail(input: Float32Array, frames: number) {
  if (!Number.isSafeInteger(frames) || frames < 1 || frames > input.length)
    throw RangeError('循环长度无效')
  const loop = input.slice(0, frames)
  for (let i = frames; i < input.length; i++) loop[i % frames] += input[i]
  return loop
}

/** @brief 单声道或立体声 16 位有符号小端 PCM，保留原音量，同步降低过高的峰值。 */
export function encodeWave(channels: readonly Float32Array[], rate: number) {
  const count = channels.length,
    frames = channels[0]?.length
  if (
    (count !== 1 && count !== 2) ||
    !frames ||
    !Number.isSafeInteger(rate) ||
    rate < 8000 ||
    rate > 192000
  )
    throw RangeError('WAV 声道或采样率无效')
  const stride = count * 2,
    bytes = frames * stride
  if (bytes > 0xffffffff - 36) throw RangeError('WAV 文件过大')
  let peak = 0
  for (const samples of channels) {
    if (samples.length !== frames) throw RangeError('声道长度不一致')
    for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(samples[i]))
  }
  if (!Number.isFinite(peak) || peak < 0.001) throw RangeError('音轨无法播放或没有有效信号')
  const gain = Math.min(1, 0.96 / peak)
  const data = new Uint8Array(44 + bytes)
  const header = new DataView(data.buffer)
  const ascii = (n: number, s: string) => data.set(new TextEncoder().encode(s), n)
  ascii(0, 'RIFF')
  header.setUint32(4, 36 + bytes, true)
  ascii(8, 'WAVEfmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, count, true)
  header.setUint32(24, rate, true)
  header.setUint32(28, rate * stride, true)
  header.setUint16(32, stride, true)
  header.setUint16(34, 16, true)
  ascii(36, 'data')
  header.setUint32(40, bytes, true)
  let offset = 44
  for (let i = 0; i < frames; i++)
    for (let ch = 0; ch < count; ch++) {
      header.setInt16(offset, Math.round(channels[ch][i] * 32767 * gain), true)
      offset += 2
    }
  return { data, rate, frames, channels: count, peak: peak * gain }
}
