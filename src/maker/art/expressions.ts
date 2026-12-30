/** @file 三语演出的共用表情时间表。每位作者单独提供画笔和图集署名。 */
import type { Pixel } from './iris/ink.ts'
import type { strip } from './strip.ts'

const emotions = ['', 'smile', 'sad', 'shock', 'angry'] as const
export type Emotion = (typeof emotions)[number]
export interface CloseUp {
  mood: Emotion
  blink: boolean
  mouth: number
  tilt: number
}
export type FaceFrame = (p: Pixel, expression: CloseUp) => void

/** @brief 每个表情各有休息、眨眼、短元音和长元音。对白停顿后自动切回相同情绪。 */
export function expressions(sheet: typeof strip, draw: FaceFrame) {
  const clips: Parameters<typeof sheet>[1] = {}
  for (const [i, mood] of emotions.entries()) {
    const n = i * 4,
      b = mood ? 'face.' + mood : ''
    clips[b || 'idle'] = [[n, n, n, n, n, n, n, n, n, n, n, n + 1], 4]
    clips[b ? b + '.talk' : 'talk'] = [[n + 2, n + 3, n + 2, n, n + 3, n + 2, n], 14]
  }
  return sheet(
    {
      w: 44,
      h: 44,
      count: 20,
      columns: 5,
      paint(p, i) {
        const t = i % 4,
          mood = emotions[Math.floor(i / 4)]
        draw(p, {
          mood,
          blink: t === 1,
          mouth: [0, 0, 1, 3][t],
          tilt: (mood === 'sad' ? 1 : mood === 'shock' ? -1 : 0) - (t === 3 ? 1 : 0),
        })
      },
    },
    clips,
  )
}
