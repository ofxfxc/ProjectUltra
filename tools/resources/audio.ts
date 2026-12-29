/** @file 复用游戏中的音色、按键反馈和原创场景配乐，使用离线音频设备导出。 */
import { Bus } from '../../src/player/sound/synth.ts'
import { playStep, tempo } from '../../src/player/sound/music.ts'
import { patches, effect } from '../../src/player/sound/effects.ts'
import { voices, voicePCM } from '../../src/player/sound/voice.ts'
import { encodeWave, foldTail } from './wave.ts'

const rate = 44100

const effects = Object.keys(patches) as (keyof typeof patches)[]
const tracks = Object.keys(tempo) as (keyof typeof tempo)[]
/** @brief 每个文件独立渲染，避免同时展开多首曲目的采样。 */
export const sounds = {
  effects,
  tracks,
  voices: voices.flatMap((style, id) =>
    Array.from({ length: 6 }, (_, variant) => ({ id, variant, interval: style.interval })),
  ),
}

async function renderEffect(id: keyof typeof patches) {
  const end = Math.max(...patches[id].map((tone) => tone[3] + (tone[5] ?? 0)))
  const c = new OfflineAudioContext(2, Math.ceil(end * rate), rate)
  effect(new Bus(c.destination, patches[id].length), 0, id)
  const samples = await c.startRendering()
  return encodeWave([samples.getChannelData(0), samples.getChannelData(1)], rate)
}

async function renderTrack(track: keyof typeof tempo) {
  const step = 15 / tempo[track]
  const frames = Math.round(256 * step * rate)
  const c = new OfflineAudioContext(2, frames * 2, rate)
  // 一次性排程，不使用实时总线的并发音符上限。末尾延音折回同一采样边界。
  const bus = new Bus(c.destination, Number.MAX_SAFE_INTEGER)
  for (let i = 0; i < 256; i++) playStep(bus, track, i, i * step)
  const song = await c.startRendering()
  return encodeWave(
    [0, 1].map((ch) => foldTail(song.getChannelData(ch), frames)),
    rate,
  )
}

async function encode(rendered: ReturnType<typeof encodeWave> | Promise<ReturnType<typeof encodeWave>>) {
  const { data, ...meta } = await rendered
  const decoder = new OfflineAudioContext(meta.channels, 1, meta.rate)
  const copy = await decoder.decodeAudioData(data.slice().buffer)
  if (
    copy.length !== meta.frames ||
    copy.numberOfChannels !== meta.channels ||
    copy.sampleRate !== meta.rate
  )
    throw Error('解码后的时长或声道不匹配')
  const reader = new FileReader()
  const base64 = await new Promise<string>((resolve, reject) => {
    reader.onerror = () => reject(reader.error)
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.readAsDataURL(new Blob([data], { type: 'audio/wav' }))
  })
  return { ...meta, base64 }
}

/** @brief 输出声部文件，采样率与音乐节拍可从结果和目录读取。 */
export const audio = {
  sounds,
  tempo,
  effect: (id: keyof typeof patches) => encode(renderEffect(id)),
  track: (name: keyof typeof tempo) => encode(renderTrack(name)),
  voice: ({ id, variant }: { id: number; variant: number }) =>
    encode(encodeWave([voicePCM(voices[id], variant, 24000)], 24000)),
}
