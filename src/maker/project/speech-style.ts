/** @file 对白框的可保存样式。只储存覆盖项，未改过的字段跟随主题与排版器。 */
import { integer, object, pick, valid } from './schema.ts'

export const docks = ['auto', 'top', 'bottom'] as const
export const portraitSides = ['left', 'right'] as const
export const dialogueSizes = {
  size: [10, 64],
  nameSize: [0, 40],
  portraitSize: [0, 144],
  choiceSize: [10, 38],
  choicesPerRow: [1, 4],
  width: [256, 768],
  height: [128, 432],
} as const
export const dialogueColors = ['background', 'border', 'speakerColor', 'selectedColor'] as const
export const fontKeys = Object.keys(dialogueSizes) as (keyof typeof dialogueSizes)[]
export type SpeechStyle = Partial<
  Record<keyof typeof dialogueSizes, number> &
    Record<(typeof dialogueColors)[number], string> & {
      dock: (typeof docks)[number]
      portraitSide: (typeof portraitSides)[number]
    }
>

/** @brief 固定布局允许隐藏姓名或头像。其余值交给实际文字量与屏幕空间约束。 */
export function readSpeechStyle(value: unknown, path: string): SpeechStyle {
  const row = object(value, path),
    out: SpeechStyle = {}
  if (row.dock !== undefined) out.dock = pick(docks, row.dock, path + '.dock')
  if (row.portraitSide !== undefined)
    out.portraitSide = pick(portraitSides, row.portraitSide, path + '.portraitSide')
  for (const field of fontKeys) {
    if (row[field] === undefined) continue
    const at = path + '.' + field
    const n = integer(row[field], dialogueSizes[field], at)
    if (field === 'nameSize') valid(!n || n >= 10, at)
    out[field] = n
  }
  for (const field of dialogueColors) {
    const c = row[field]
    if (c === undefined) continue
    valid(typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), path + '.' + field)
    out[field] = c
  }
  return out
}
