/** @file Canvas 的实际字宽、字号与基线。所有宽度均为逻辑像素。 */
import type { Ink } from './paint.ts'

/** @brief 可在自定义字体还没有字形时继续使用默认内嵌字库。 */
export const fallbackFonts = '"UltraPixel","Courier New","Noto Sans CJK SC","Microsoft YaHei",monospace'

/** @brief Canvas 字体栈与字号。font 为 CSS font-family 部分，size 为逻辑像素。 */
export interface Typeface {
  font?: string
  size?: number
  lineHeight?: number
}

export const limit = (n: number | undefined, fallback: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(n !== undefined && Number.isFinite(n) ? n : fallback)))

export function fontFace(size: number, font?: string) {
  return size + 'px ' + (font ? font + ',' : '') + fallbackFonts
}

const minimum = (size: number) => Math.min(size, Math.max(12, Math.floor(size * 0.75)))

const splitter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined

/** @brief 在指定宽度内优先使用完整的整数像素字号，达到下限后按字素加省略号。不会按水平方向拉伸。 */
export function fitLabel(
  c: Ink,
  value: string,
  width: number,
  size: number,
  min = minimum(size),
  font?: string,
) {
  const original = c.font
  try {
    return measure(c, value, width, size, min, font)
  } finally {
    c.font = original
  }
}

function measure(c: Ink, value: string, width: number, size: number, min: number, font?: string) {
  let shown = limit(size, 18, 1, 256)
  const lower = limit(min, 12, 1, shown)
  c.font = fontFace(shown, font)
  if (!(width > 0) || !value) return { value: '', size: shown, width: 0 }
  let used = c.measureText(value).width
  if (used > width && shown > lower) {
    shown = limit(Math.floor((shown * width) / used), lower, lower, shown - 1)
    c.font = fontFace(shown, font)
    used = c.measureText(value).width
    while (used > width && shown > lower) {
      c.font = fontFace(--shown, font)
      used = c.measureText(value).width
    }
  }
  if (used <= width) return { value, size: shown, width: used }
  const ellipsis = '…'
  if (c.measureText(ellipsis).width > width) return { value: '', size: shown, width: 0 }
  const chars = splitter ? Array.from(splitter.segment(value), (s) => s.segment) : Array.from(value)
  let lo = 0,
    hi = chars.length
  const prefix = (n: number) => chars.slice(0, n).join('').trimEnd() + ellipsis
  while (lo + 1 < hi) {
    const mid = (hi + lo) >> 1
    if (c.measureText(prefix(mid)).width <= width) lo = mid
    else hi = mid
  }
  const result = prefix(lo)
  return { value: result, size: shown, width: c.measureText(result).width }
}

/** @brief 使用与排版相同的字体栈和省略规则绘制一行。返回最终尺寸，供光标、装饰和命中区域使用。 */
export function label(
  c: Ink,
  value: string,
  x: number,
  y: number,
  width: number,
  size: number,
  color: Ink['fillStyle'],
  font?: string,
  align: CanvasTextAlign = 'left',
) {
  const fit = measure(c, value, width, size, minimum(size), font)
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(fit.value, Math.round(x), Math.round(y))
  return fit
}
