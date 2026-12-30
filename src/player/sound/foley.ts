/** @file 原创机械拟音和短促的笑声。沿用播放器与 WAV 导出的同一组音色层。 */
import type { Tone } from './synth.ts'

/** @brief 电机起转，间隔逐渐收短。相邻的两击分别来自齿轮和压片门。 */
export function projector(): Tone[] {
  const tones: Tone[] = [
    ['triangle', 43, 84, 0.78, 0.078, 0, 0, 0.08],
    ['noise', 230, 430, 0.82, 0.052, 0, 0.18, 0.18],
  ]
  let time = 0
  for (let i = 0; i < 9; i++) {
    tones.push(['noise', 2400 + i * 37, 582, 0.044, i % 2 ? 0.092 : 0.114, time, -0.24, 0.002])
    tones.push(['triangle', 346, 85, 0.027, 0.043, time + 0.021, 0.18])
    time += 0.099 - i * 0.006
  }
  return tones
}

/** @brief 模拟气声、声带和两个共振区。三个气团的起音、长度和音高分别衰减。 */
export function chuckle(): Tone[] {
  const tones: Tone[] = []
  for (const [at, hz, end, duration, gain] of [
    [0, 214, 151, 0.19, 0.107],
    [0.157, 176, 129, 0.15, 0.091],
    [0.28, 142, 113, 0.22, 0.069],
  ]) {
    tones.push(['noise', 1070, 510, duration * 0.52, gain * 0.95, at, -0.05, 0.017])
    for (const [multiple, amount] of [
      [1, 0.4],
      [2, 0.52],
      [3, 0.76],
      [4, 1],
      [5, 0.45],
      [7, 0.17],
      [8, 0.21],
    ]) {
      tones.push(['sine', hz * multiple, end * multiple, duration, gain * amount, at + 0.025, 0, 0.021])
    }
  }
  return tones
}
