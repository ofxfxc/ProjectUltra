/** @brief 一个字素的显示时间和样式。 */
export interface Glyph {
  value: string
  color: string
  time: number
  voice: number
}

/**
 * @brief 将对白编译为带时间戳的字素，支持换行、等待、颜色、声线和语速。
 * @details 只识别有限标记，不执行外来脚本。时间单位为秒。未知标记原样显示。
 */
export function typeset(source: string, rate = 30, voice = 0): Glyph[] {
  const out: Glyph[] = []
  const initialVoice = Number.isSafeInteger(voice) && voice >= 0 ? voice % 5 : 0
  voice = initialVoice
  const speed = Number.isFinite(rate) && rate > 0 ? rate : 30
  let t = 0,
    color = '#fff',
    cps = speed
  const segmenter =
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : undefined
  for (const [index, part] of source
    .split(/(\{(?:wait:[0-9]+(?:\.[0-9]+)?|speed:[0-9]+|voice:[0-9]+|color:#[0-9a-fA-F]{6}|reset)\})/)
    .entries()) {
    if (!part) continue
    if (part === '{reset}') {
      color = '#fff'
      cps = speed
      voice = initialVoice
      continue
    }
    if (index % 2 === 1) {
      const [tag, v] = part.slice(1, -1).split(':')
      if (tag === 'wait' && Number.isFinite(Number(v))) t += Math.min(30, Number(v))
      if (tag === 'speed') cps = Math.max(1, Math.min(240, Number(v)))
      if (tag === 'voice' && Number.isSafeInteger(Number(v))) voice = Number(v) % 5
      if (tag === 'color' && /^#[a-f0-9]{6}$/i.test(v)) color = v
      continue
    }
    const chars = segmenter ? Array.from(segmenter.segment(part), (s) => s.segment) : Array.from(part)
    for (const value of chars) {
      out.push({ value, color, time: t, voice })
      t += (/[。？！!?]/.test(value) ? 4 : /[，、,]/.test(value) ? 2 : 1) / cps
    }
  }
  return out
}
