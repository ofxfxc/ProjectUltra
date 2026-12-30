/** @file 直通 RGBA 贴图的 source-over 合成。按原生字节取通道，透明背景不会产生黑边。 */

/** @internal 不足半个 alpha 量级时不改变颜色、遮挡与拾取。 */
export function cover(
  dst: Uint8ClampedArray,
  out: number,
  src: Uint8Array,
  at: number,
  opacity: number,
) {
  const a = (src[at + 3] * opacity) / 255,
    b = ((1 - a) * dst[out + 3]) / 255,
    coverage = a + b
  if (a <= 0.5 / 255) return false
  for (let i = 0; i < 3; i++) dst[out + i] = (src[at + i] * a + dst[out + i] * b) / coverage
  dst[out + 3] = coverage * 255
  return true
}
