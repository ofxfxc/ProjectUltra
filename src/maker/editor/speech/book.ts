/** @file 台词弹窗的局部工作副本。面板内撤销、切换译文和试读不影响整张地图的历史。 */
import {
  type Speech,
  emptyWords,
  readSpeech,
  maxSpeech,
  type Answer,
  type Decision,
} from '../../project/speech.ts'
import type { Piece } from '../../project/pieces.ts'
import type { Locale } from '../../project/draft.ts'
interface Cursor {
  index: number
  pick: number
}
interface Version extends Cursor {
  rows: Speech[]
}
const limit = 64

/** @brief 复制、移动和撤销时，四种选项、条件、回应和三语文字共同移动。 */
export class Book {
  private trails: Version[] = []
  private future: Version[] = []
  private group = ''
  private current: Version
  locale: Locale
  constructor(piece: Piece, locale: Locale) {
    this.locale = locale
    this.current = {
      index: 0,
      pick: -1,
      rows: piece.speech ? readSpeech(piece.speech, 'speech') : [{ text: { ...piece.text } }],
    }
  }
  get rows() {
    return this.current.rows
  }
  get index() {
    return this.current.index
  }
  get pick() {
    return this.current.pick
  }
  get row() {
    return this.rows[this.index]
  }
  get answer(): Answer | undefined {
    return this.row.answers?.[this.pick]
  }
  get action(): Decision {
    return this.answer ?? this.row
  }
  get back() {
    return !!this.trails.length
  }
  get forward() {
    return !!this.future.length
  }
  get full() {
    return this.rows.length >= maxSpeech.lines
  }
  get filled() {
    return !!this.row.auto || (this.row.answers?.length ?? 0) >= maxSpeech.answers
  }
  split() {
    this.group = ''
  }
  /** @brief 只改变选择，不产生一条历史。 */
  select(index: number, pick = -1) {
    if (!this.rows[index] || (pick !== -1 && !this.rows[index].answers?.[pick])) return false
    this.split()
    this.current = { ...this.current, index, pick }
    return true
  }
  private change(f: (v: Version) => void, group = '') {
    const v = { ...this.current, rows: structuredClone(this.rows) }
    f(v)
    v.rows = readSpeech(v.rows, 'speech')
    if (JSON.stringify(v) === JSON.stringify(this.current)) return false
    if (!group || group !== this.group) {
      this.trails.push(this.current)
      if (this.trails.length > limit) this.trails.shift()
    }
    this.group = group
    this.current = v
    this.future = []
    return true
  }
  update(f: (row: Speech, a?: Answer) => void, group = '') {
    return this.change((v) => {
      const row = v.rows[v.index]
      f(row, row.answers?.[v.pick])
    }, group)
  }
  act(f: (entry: Decision) => void) {
    return this.update((row, a) => f(a ?? row))
  }
  /** @brief 移动当前条目。选中分支时只移动该分支。 */
  shift(n: -1 | 1) {
    if (this.answer) {
      const at = this.pick + n
      if (!this.row.answers?.[at]) return false
      return this.change((v) => {
        const rows = v.rows[v.index].answers!
        rows.splice(at, 0, ...rows.splice(v.pick, 1))
        v.pick = at
      })
    }
    const at = this.index + n
    if (!this.rows[at]) return false
    return this.change((v) => {
      v.rows.splice(at, 0, ...v.rows.splice(v.index, 1))
      v.index = at
    })
  }
  insert(copy = false) {
    if (this.full) return false
    return this.change((v) => {
      const row = copy ? structuredClone(v.rows[v.index]) : { text: emptyWords() }
      v.rows.splice(++v.index, 0, row)
      v.pick = -1
    })
  }
  option() {
    if (this.filled) return false
    return this.change((v) => {
      const answers = (v.rows[v.index].answers ??= [])
      v.pick = answers.push({ text: emptyWords() }) - 1
    })
  }
  remove() {
    if (!this.answer && this.rows.length === 1) return false
    return this.change((v) => {
      if (v.pick === -1) {
        v.rows.splice(v.index, 1)
        v.index = Math.min(v.index, v.rows.length - 1)
      } else {
        const row = v.rows[v.index]
        row.answers!.splice(v.pick, 1)
        if (!row.answers!.length) delete row.answers
        v.pick = -1
      }
    })
  }
  undo(redo = false) {
    const [from, to] = redo ? [this.future, this.trails] : [this.trails, this.future]
    const next = from.pop()
    if (!next) return false
    this.split()
    to.push(this.current)
    this.current = next
    return true
  }
}
