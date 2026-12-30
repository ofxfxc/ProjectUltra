/** @file 复用游戏中的音色、按键反馈和原创场景配乐，用实际音频设备的解码器验证导出结果。 */
import { renderEffect, renderTrack } from './pcm.ts'
import { tempo } from '../../src/player/sound/music.ts'
import { patches } from '../../src/player/sound/effects.ts'
import { voices, voicePCM } from '../../src/player/sound/voice.ts'
import { encodeWave } from './wave.ts'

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

async function encode(rendered: ReturnType<typeof encodeWave>) {
  const { data, ...meta } = rendered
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
