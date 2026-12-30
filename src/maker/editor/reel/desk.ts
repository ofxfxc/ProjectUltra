/** @file 分镜的本地撤销栈。只有“应用到对白”才提交一次修改。 */
import { readReel, reelLimits, type Reel, type Strip } from '../../project/reel.ts'
import { emptyWords } from '../../project/speech.ts'

interface Take {
  background?: string
  tracks: Strip[]
  index: number
}

/** @brief 插入点和文字语言独立于历史版本。轨道顺序决定画面前后关系。 */
export class Desk {
  private state: Take
  private before: Take[] = []
  private after: Take[] = []
  private group = ''
  constructor(reel?: Reel, index = 0) {
    this.state = {
      background: reel ? reel.background : '#080714',
      tracks: structuredClone([...(reel?.tracks ?? [])]),
      index: reel?.tracks[index] ? index : 0,
    }
  }
  get index() {
    return this.state.index
  }
  get tracks(): readonly Strip[] {
    return this.state.tracks
  }
  get selected(): Strip | undefined {
    return this.state.tracks[this.index]
  }
  get background() {
    return this.state.background
  }
  get duration() {
    return this.tracks.reduce((n, t) => Math.max(n, t.at + t.duration), 0)
  }
  get full() {
    return this.tracks.length >= reelLimits.tracks
  }
  get back() {
    return !!this.before.length
  }
  get forward() {
    return !!this.after.length
  }
  result() {
    return this.tracks.length ? readReel(this.state) : undefined
  }
  split() {
    this.group = ''
  }
  select(index: number) {
    if (this.tracks[index]) this.state = { ...this.state, index }
    this.split()
  }
  undo(redo = false) {
    const next = (redo ? this.after : this.before).pop()
    if (!next) return false
    this.split()
    const save = redo ? this.before : this.after
    save.push(this.state)
    this.state = next
    return true
  }
  private edit(fn: (v: Take) => void, group = '') {
    const next = structuredClone(this.state)
    fn(next)
    if (next.tracks.length) readReel(next)
    if (JSON.stringify(next) === JSON.stringify(this.state)) return false
    if (!group || group !== this.group) {
      this.before.push(this.state)
      if (this.before.length > 64) this.before.shift()
    }
    this.group = group
    this.state = next
    this.after = []
    return true
  }
  paint(color?: string, group = '') {
    return this.edit((v) => {
      v.background = color
    }, group)
  }
  update(change: (s: Strip) => void, group = '') {
    if (!this.selected) return false
    return this.edit((v) => change(v.tracks[v.index]), group)
  }
  add(kind: Strip['kind'], time: number, sprite?: { source: string; clip: string }) {
    if (this.full || (kind === 'sprite' && !sprite)) return false
    const at = Math.max(0, Math.min(Math.round(time), reelLimits.time - 1))
    const duration = Math.min(reelLimits.time - at, kind === 'cue' ? 150 : 2400)
    const track: Strip =
      kind === 'cue'
        ? { kind, at, duration, sound: 'bellHigh' }
        : kind === 'caption'
          ? { kind, at, duration, text: emptyWords(), size: 28, fadeIn: 160, fadeOut: 160 }
          : kind === 'plate'
            ? { kind, at, duration, w: 512, h: 88, color: '#302343' }
            : { kind, at, duration, ...sprite! }
    return this.edit((v) => {
      v.index = v.tracks.push(track) - 1
    })
  }
  copy() {
    if (this.full || !this.selected) return false
    return this.edit((v) => {
      v.tracks.splice(v.index, 0, structuredClone(v.tracks[v.index]))
      v.index++
    })
  }
  shift(n: 1 | -1) {
    if (!this.tracks[this.index + n]) return false
    return this.edit((v) => {
      const [s] = v.tracks.splice(v.index, 1)
      v.index += n
      v.tracks.splice(v.index, 0, s)
    })
  }
  remove() {
    if (!this.selected) return false
    return this.edit((v) => {
      v.tracks.splice(v.index, 1)
      v.index = Math.max(0, Math.min(v.tracks.length - 1, v.index))
    })
  }
}
