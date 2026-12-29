/** @file 复制到独立模板 src/assets/。引用的素材跟随入口打包，无需发布整个素材目录。 */
import { Animator } from 'project-ultra'
import { importAseprite } from 'project-ultra/author'
import { createTheme } from 'project-ultra/kit'
import {
  drawSprite,
  loadSprite,
  voiceBank,
  voices,
  decodeAudio,
  setEffect,
  type Skin,
} from 'project-ultra/player'
import sprite from './sprites/enemy-moth.png'
import data from './sprites/enemy-moth.json' with { type: 'json' }
import tick from './effects/graze.wav'
import a from './voices/4-0.wav'
import b from './voices/4-1.wav'
import c from './voices/4-2.wav'
import d from './voices/4-3.wav'
import e from './voices/4-4.wav'
import f from './voices/4-5.wav'

const clips = new Animator(importAseprite(data), 'idle')
const fallback = createTheme().drawEnemy
let image: HTMLImageElement | undefined

/** @brief 用六个音节覆盖模板向导的 4 号声线，同时更换擦弹音。 */
async function loadSound() {
  if (typeof OfflineAudioContext === 'undefined') return
  const decoder = new OfflineAudioContext(1, 1, 48000)
  const [graze, ...samples] = await Promise.all(
    [tick, a, b, c, d, e, f].map((wav) => decodeAudio(wav, decoder)),
  )
  voiceBank.set(4, { samples, interval: voices[4].interval, gain: 1 })
  setEffect('graze', { buffer: graze, gain: 1 })
}
void loadSound().catch(console.warn)
void loadSprite(sprite)
  .then((loaded) => {
    image = loaded
  })
  .catch(console.warn)

/** @brief 在 createTheme 中指定 drawEnemy: moth。图像加载期间使用模板原来的敌人。 */
export const moth: Skin['drawEnemy'] = (ctx, i, x, y, t, mercy, battle, pose) => {
  if (!image) return fallback(ctx, i, x, y, t, mercy, battle, pose)
  const hit = ['hurt', 'frozen', 'defeated'].includes(pose.state)
  const name = hit ? 'hurt' : mercy >= 100 ? 'ready' : pose.tired ? 'tired' : 'idle'
  const frame = clips.sample(name, hit ? pose.age : t)
  drawSprite(ctx, image, frame, x, y, { anchor: data.meta.anchor })
}
