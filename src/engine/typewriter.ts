import { fieldDefaults } from './fields.ts'

/** @brief 一个字素的显示时间、声线和当前的演出标记。 */
export interface Glyph {
  value: string
  color: string
  time: number
  voice: number
  silent?: boolean
  /** @brief 肖像表情键，由作者的肖像画笔处理。 */
  face?: string
  /** @brief 摇动与波浪振幅，单位为逻辑像素。 */
  shake?: number
  wave?: number
}

const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined
const token =
  /(\{(?:wait:[0-9]+(?:\.[0-9]+)?|speed:[0-9]+|voice:(?:[0-9]+|off)|color:#[0-9a-fA-F]{6}|face:[\w.-]{1,64}|(?:wave|shake):[0-9]+|reset)\})/
/** @brief 去掉逐字器实际消耗的标记，绑定变量取静态缺省值，普通插值变量、未知标记和换行保留。 */
export function plainSpeech(text: string) {
  return fieldDefaults(text).replace(new RegExp(token, 'g'), '')
}

/** @brief 发布前检查对白是否含未识别的花括号标记。与逐字播放共用标记语法。 */
export function validSpeechMarkup(text: string) {
  return !/[{}]/.test(plainSpeech(text))
}

const audible = /[\p{L}\p{N}]/u

/**
 * @brief 将对白编译为按时显示的字素。可标记等待、颜色、声线、语速、表情、抖动与波浪。
 * @details 只接受声明的标签，未知标记按原文显示。不执行作者传入的脚本。时间单位为秒。
 */
export function typeset(source: string, rate = 30, voice = 0): Glyph[] {
  const out: Glyph[] = []
  const initialVoice = Number.isSafeInteger(voice) && voice >= 0 ? voice : 0
  const speed = Number.isFinite(rate) && rate > 0 ? rate : 30
  let style: Omit<Glyph, 'time' | 'value'> = { color: '#fff', voice: initialVoice }
  let t = 0,
    cps = speed
  for (const [index, part] of fieldDefaults(source).split(token).entries()) {
    if (!part) continue
    if (part === '{reset}') {
      style = { color: '#fff', voice: initialVoice }
      cps = speed
      continue
    }
    if (index % 2 === 1) {
      const [tag, v] = part.slice(1, -1).split(':')
      const n = Number(v)
      if (tag === 'wait' && Number.isFinite(n)) t += Math.min(30, n)
      if (tag === 'speed') cps = Math.max(1, Math.min(240, n))
      if (tag === 'voice') {
        if (v === 'off') style.silent = true
        else if (Number.isSafeInteger(n)) {
          style.voice = n
          delete style.silent
        }
      }
      if (tag === 'wave' || tag === 'shake') style[tag] = Math.min(10, n)
      if (tag === 'face') style.face = v
      if (tag === 'color') style.color = v
      continue
    }
    const chars = segmenter ? Array.from(segmenter.segment(part), (s) => s.segment) : Array.from(part)
    for (const value of chars) {
      out.push({ value, time: t, ...style })
      t += (/[。？！!?…]/u.test(value) ? 4 : /[，、,：；:;]/u.test(value) ? 2 : 1) / cps
    }
  }
  return out
}

/** @brief 帧间跨过多个字时只播放末个有声字。跳过空白、标点、表情和静默段。 */
export function spokenBetween(glyphs: readonly Glyph[], from: number, to: number): Glyph | undefined {
  for (let i = Math.min(glyphs.length, to) - 1; i >= Math.max(0, from); i--) {
    const g = glyphs[i]
    if (!g.silent && audible.test(g.value)) return g
  }
}

/** @brief 根据字序和时钟计算整像素偏移，暂停时与重绘时均保持相同的画面。 */
export function glyphOffset(glyph: Glyph, index: number, time: number) {
  const jitter = glyph.shake ?? 0
  const phase = Math.floor(time * 24) + index * 137
  return {
    x: Math.round(jitter * Math.sin(phase * 13.37)),
    y: Math.round(
      jitter * Math.cos(phase * 28.1) + (glyph.wave ?? 0) * Math.sin(time * 7 + index * 0.62),
    ),
  }
}
