/** @file 菜单说明的阅读时钟。独立画布和战斗共享逻辑时间，各自记录阅读起点。 */
import { paginate, typeset, type Encounter } from '../../engine/index.ts'
import type { Ink } from '../paint.ts'
import { fitLabel, fontFace } from '../typography.ts'

interface Clock {
  key: string
  start: number
  last: number
}
const clocks = new WeakMap<Encounter, WeakMap<Ink, Clock>>()

/** @internal 光标移到另一项、提示文案改变、回放倒退时从第一页开始。重复绘制同一帧不推进。 */
export function notePage(c: Ink, b: Encounter, key: string, count: number, seconds: number) {
  const { elapsed } = b
  let readers = clocks.get(b)
  if (!readers) clocks.set(b, (readers = new WeakMap()))
  const id = b.stage + '/' + b.cursor + '/' + key
  let clock = readers.get(c)
  if (!clock || clock.key !== id || elapsed < clock.last) {
    clock = { key: id, start: elapsed, last: elapsed }
    readers.set(c, clock)
  }
  clock.last = elapsed
  const age = (elapsed - clock.start) / seconds
  return { page: Math.floor(age) % Math.max(1, count), progress: age - Math.floor(age) }
}

const screens = new WeakMap<Ink, { key: string; pages: string[] }>()

/** @internal 名牌宽度变化时才重新分行。先尝试保留完整短句，超长文本按单词和字素切页。 */
export function listNotes(c: Ink, notes: readonly string[], width: number, font?: string) {
  const key = JSON.stringify([
    typeof document === 'undefined' ? '' : document.fonts?.status,
    width,
    font,
    notes,
  ])
  const prev = screens.get(c)
  if (prev?.key === key) return prev.pages
  const pages: string[] = []
  c.save()
  try {
    c.font = fontFace(16, font)
    const fits = (s: string) => fitLabel(c, s, width, 16, 14, font).value === s
    function publish(line: string) {
      if (fits(line)) {
        pages.push(line)
        return
      }
      const parts = paginate(typeset(line), {
        width,
        rows: 1,
        lineHeight: 18,
        measure: (g) => Math.ceil(c.measureText(g).width),
      })
      for (const part of parts) {
        const value = part
          .map((g) => g.value)
          .join('')
          .trim()
          .replace(/^·\s+|\s+·$/gu, '')
        if (value) pages.push(value)
      }
    }
    for (const line of notes) {
      const [heading, ...facts] = line.split(' · ')
      if (!facts.length || fits(line)) {
        publish(line)
        continue
      }
      let pending = heading
      for (const fact of facts) {
        const joined = pending + ' · ' + fact
        if (fits(joined)) {
          pending = joined
          continue
        }
        publish(pending)
        const subject = heading + ' · ' + fact
        pending = fits(subject) ? subject : fact
      }
      publish(pending)
    }
  } finally {
    c.restore()
  }
  screens.set(c, { key, pages })
  return pages
}
