/** @file 实时和文件合成约定。滤波器使用线性 Q，噪声每秒循环一次。 */

/** @brief 正弦分量系数。让实时节点与离线工具使用同一组泛音。 */
export const partials = [0, 1, 0.49, 0.17, -0.06, -0.16, -0.09, 0.025, 0.055] as const
export const resonance = 0.68

/** @brief 写入可复现的单声道白噪声。不读取游戏随机数。 */
export function fillNoise(samples: Float32Array) {
  let seed = 9031
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samples[i] = seed / 2147483648 - 1
  }
  return samples
}
