/** @file 近景另画。静止眨眼、开口节拍和剪影分层，口型可跟随文字的发声时钟。 */
import { type Pixel, sheet, ink, chalk, blush, aqua, brown, gold, port, tomato } from './light.ts'

const emotions = ['', 'smile', 'sad', 'shock', 'angry'] as const
export type Emotion = (typeof emotions)[number]
export interface CloseUp {
  mood: Emotion
  blink: boolean
  mouth: number
  tilt: number
}
type Frame = (p: Pixel, expression: CloseUp) => void

/** @brief 每个表情各有休息、眨眼、短元音和长元音。对白停顿后自动切回相同情绪。 */
export function closeUp(draw: Frame) {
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

export function eye(
  p: Pixel,
  x: number,
  y: number,
  a: CloseUp,
  left: boolean,
  color: string,
  dark = false,
) {
  const { mood, blink } = a
  const sign = left ? 1 : -1,
    joy = mood === 'smile',
    wide = mood === 'shock'
  const line = dark ? chalk : ink
  if (mood === 'angry' || mood === 'sad') {
    const v = mood === 'angry' ? 1 : -1
    p.line(x - 3 * sign, y - 5 - v, x + 2 * sign, y - 5 + v, line)
    p.line(x - 3 * sign, y - 4 - v, x + sign, y - 4 + v, line)
  }
  if (blink || joy) {
    p.rect(x - 2, y, 5, 1, line)
    if (joy) {
      p.rect(x - 1, y - 1, 3, 1, line)
      p.rect(x - 3, y + 1, 1, 1, line)
      p.rect(x + 3, y + 1, 1, 1, line)
    }
    return
  }
  if (wide) {
    p.oval(x, y, 4, 5, ink)
    p.oval(x, y, 3, 4, chalk)
    p.rect(x - 1, y - 2, 3, 5, ink)
    p.rect(x, y, 1, 3, color)
  } else {
    p.rect(x - 2, y - 3, 5, 7, ink)
    p.rect(x - 3, y - 3, 6, 1, line)
    p.rect(x - 1, y - 2, 3, 5, color)
    p.rect(x, y - 2, 1, 4, ink)
    p.rect(x - 1, y - 2, 2, 2, chalk)
  }
  if (mood === 'sad') {
    p.line(x - 2 * sign, y + 3, x + sign, y + 3, aqua)
    if (!left) p.rect(x - 2 * sign, y + 4, 1, 3, aqua)
  }
}
export function mouth(p: Pixel, x: number, y: number, a: CloseUp, dark = false) {
  const c = dark ? gold : port
  const r = a.mood === 'shock' ? 2 : 3
  if (a.mouth) {
    p.oval(x, y, r, a.mouth, ink)
    p.rect(x - 1, y + Math.min(a.mouth - 1, 1), 3, 1, tomato)
    if (a.mouth > 1) p.rect(x - 2, y - 2, 4, 1, chalk)
  } else if (a.mood === 'shock') p.oval(x, y, 1, 2, c)
  else {
    p.rect(x - 2, y, 5, 1, c)
    if (a.mood === 'smile') {
      p.line(x + 2, y, x + 4, y - 2, c)
      p.line(x - 2, y, x - 3, y - 1, c)
    } else if (a.mood === 'sad' || a.mood === 'angry') {
      p.rect(x + 3, y + 1, 1, 1, c)
      p.rect(x - 3, y + 1, 1, 1, c)
    }
  }
  if (!dark && a.mood === 'smile')
    for (const j of [-1, 1])
      for (let i = 0; i < 3; i++)
        p.line(x + j * 8 + i * 2, y - 4, x + j * 8 + i * 2 - 1, y - 2, i === 1 ? brown : blush)
}
