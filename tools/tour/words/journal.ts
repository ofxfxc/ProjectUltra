/** @file 记录文字绘制指令及单字合并线索。保留出现位置与精确的绘制文本，不把排版线索认作正式台词。 */
import { csv } from '../../../src/maker/publish/csv.ts'
import type { Ink } from './probe.ts'
import type { Visible } from '../plan.ts'
import type { Walk } from '../report.ts'
import { timecode } from '../report.ts'

interface Hit {
  language: string
  room: string
  stage: string
  type: 'draw' | 'joined'
  text: string
  first: number
  last: number
  frames: number
  x: number
  y: number
  size: number
  example?: number
}

/** @brief 逐字气泡会拆开句子。只连接相邻、同字号、近似同基线、从左至右的单字符绘制。 */
export function combine(ink: readonly Ink[]) {
  const joined: Ink[] = []
  let chain: Ink | undefined, prev: Ink | undefined
  const finish = () => {
    if (chain && Array.from(chain[0]).length > 1) joined.push(chain)
    chain = undefined
  }
  for (const tuple of ink) {
    const [text, x, y, size] = tuple
    if (!size || Array.from(text).length !== 1) {
      finish()
      continue
    }
    if (
      !chain ||
      !prev ||
      size !== prev[3] ||
      Math.abs(y - chain[2]) > Math.max(3, size * 0.3) ||
      x <= prev[1] + 0.08 * size ||
      x - prev[1] > 1.4 * size
    ) {
      finish()
      chain = [...tuple]
    } else chain[0] += text
    prev = tuple
  }
  finish()
  return joined
}

function readFrame(raw: unknown): Ink[] {
  if (!Array.isArray(raw) || raw.length > 2048) throw Error('单帧文字数据异常')
  let chars = 0
  for (const row of raw)
    if (
      !Array.isArray(row) ||
      row.length !== 4 ||
      typeof row[0] !== 'string' ||
      row[0].length > 8192 ||
      (chars += row[0].length) > 32768 ||
      !row.slice(1).every(Number.isFinite)
    )
      throw Error('单帧文字数据异常')
  return raw
}

/** @brief 缓存按语言、地点、阶段和文本去重。首末帧间允许消失再出现，frames 记录实际出现过的帧数。 */
export class WordJournal {
  private readonly rows = new Map<string, Hit>()
  private drawn = 0
  private units = 0
  private frame = 0
  private note(state: Visible, type: Hit['type'], item: Ink) {
    const [text, x, y, size] = item
    const { language, room, stage } = state
    const key = JSON.stringify([language, room, stage, type, text])
    const row = this.rows.get(key)
    if (row) {
      if (row.last !== this.frame) {
        row.last = this.frame
        row.frames++
      }
    } else {
      if (this.rows.size >= 60000 || (this.units += key.length) > 4 * 1024 * 1024)
        throw Error('文字表过大，请缩短路线后分开记录')
      this.rows.set(key, {
        language,
        room,
        stage,
        type,
        text,
        first: this.frame,
        last: this.frame,
        frames: 1,
        x,
        y,
        size,
      })
    }
  }
  /** @brief 每个采样数组与同一批画面一一对应。采用该帧结束时读取的界面语言和位置。 */
  batch(last: number, count: number, previous: Visible, changes: Walk['changes'], raw: unknown) {
    if (!Array.isArray(raw) || raw.length !== count || last !== this.frame + count)
      throw Error('文字记录与实际帧号不一致')
    let i = 0,
      state = previous
    for (const list of raw) {
      this.frame++
      while (i < changes.length && changes[i].frame <= this.frame) state = changes[i++].state
      const ink = readFrame(list)
      this.drawn += ink.length
      for (const row of ink) this.note(state, 'draw', row)
      for (const row of combine(ink)) this.note(state, 'joined', row)
    }
  }
  /** @brief 只在同一帧确实有文字指令和截图时建立关联。首末帧之间的空档不能推算。 */
  mark(frame: number, n: number) {
    if (frame !== this.frame || !Number.isInteger(n) || n < 1) throw Error('文字截图位置异常')
    for (const row of this.rows.values()) if (row.last === frame) row.example ??= n
  }
  report(run: Walk) {
    if (run.error || this.frame !== run.frame) throw Error('路线未完成，无法导出文字核对表')
    const rows = Array.from(this.rows.values())
    let pos = 0
    const records = rows.map((row) => {
      while (run.steps[pos] && run.steps[pos].to < row.first) pos++
      const step = run.steps[pos]
      if (!step || step.from > row.first) throw Error('文字帧不在路线中')
      return { ...row, step: step.index, at: timecode(row.first) }
    })
    return {
      format: 'ultra.words/1' as const,
      html: run.html,
      title: run.title,
      frames: run.frame,
      calls: this.drawn,
      records,
    }
  }
}

export function wordSheet(data: ReturnType<WordJournal['report']>) {
  return csv([
    [
      'language',
      'room',
      'stage',
      'type',
      'text',
      'first_frame',
      'last_frame',
      'frames_seen',
      'first_step',
      'timecode',
      'local_x',
      'local_y',
      'font_px',
      'first_shot',
    ],
    ...data.records.map((r) =>
      [
        r.language,
        r.room,
        r.stage,
        r.type,
        r.text,
        r.first,
        r.last,
        r.frames,
        r.step,
        r.at,
        r.x,
        r.y,
        r.size,
        r.example ?? '',
      ].map(String),
    ),
  ])
}
