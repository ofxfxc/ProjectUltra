/** @file 对白只把样式编号交给核心。字号、色板和卡片大小由可卸载的显示插件提供。 */
import type { Plugin } from '../../engine/index.ts'
import { styles, type DialogueStyle } from '../../player/index.ts'
import { panelId } from './conversation.ts'
import type { Piece } from './pieces.ts'
import type { SpeechStyle } from './speech-style.ts'

/** @brief 只有填写了尺寸的轴会覆盖旧设置。宽度变化时仍由排版器居中。 */
export function applySpeechStyle(base: DialogueStyle, setting: SpeechStyle): DialogueStyle {
  const { width, height, ...style } = setting
  const out = { ...base, ...style }
  if (width !== undefined || height !== undefined) {
    out.bounds = { ...base.bounds }
    if (width !== undefined) out.bounds.w = width
    if (height !== undefined) out.bounds.h = height
  }
  return out
}

export function speechPanels(pieces: readonly Piece[]): Plugin | undefined {
  const overrides = new Map<string, SpeechStyle>()
  for (const p of pieces) {
    for (const [i, row] of (p.speech ?? []).entries())
      if (row.panel) overrides.set(panelId(p, i), row.panel)
  }
  if (!overrides.size) return
  return {
    id: 'pier/dialogue',
    api: 1,
    setup(scope) {
      styles.dialogue.patch(
        scope,
        (base, { line }) => {
          const style = line.layout && overrides.get(line.layout)
          return style ? applySpeechStyle(base, style) : base
        },
        -10,
      )
    },
  }
}
