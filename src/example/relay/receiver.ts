/** @file 电话部件使用的原声。拨片、双簧铃与线圈杂音均由短包络合成。 */
import { playEffect, type Tone } from '../../player/audio.ts'

/** @brief 话机事件音。铃舌轻重交替，机壳共振与起音错开。 */
export function ringPhone(pairs = 3) {
  const layers: Tone[] = []
  for (let j = 0; j < pairs * 2; j++) {
    const delay = j * 0.077
    const hz = j % 2 ? 1103 : 928
    const pan = j % 2 ? 0.22 : -0.22
    layers.push(
      ['noise', 2600, 720, 0.038, 0.085, delay, pan],
      ['sine', hz * 1.03, hz, 0.21, 0.107, delay, pan],
      ['sine', hz * 2.61, hz * 2.57, 0.143, 0.062, delay + 0.002, pan],
      ['triangle', hz * 0.51, hz * 0.49, 0.071, 0.046, delay + 0.004, pan],
    )
  }
  playEffect(layers)
}

/** @brief 摘机的机械回弹，拔出插头时额外产生一小段电流声。 */
export function clickReceiver(pull = false) {
  const tones: Tone[] = [
    ['noise', 580, 124, 0.083, 0.28],
    ['triangle', 224, 76, 0.074, 0.25],
    ['noise', 2700, 1013, 0.037, 0.14, 0.035],
    ['chip', 93, 62, 0.059, 0.1, 0.044],
  ]
  if (pull)
    tones.push(['sawtooth', 182, 39, 0.22, 0.055, 0.043], ['noise', 4900, 310, 0.33, 0.15, 0.049])
  playEffect(tones)
}
