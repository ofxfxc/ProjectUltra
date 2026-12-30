/** @file 编辑选区、历史与保存。不会把输入框、播放器等 DOM 对象序列化。 */
import { fresh } from '../defaults.ts'
import { importFile } from '../files.ts'
import type { Draft } from '../project/draft.ts'
import type { Target } from '../project/placement.ts'
import type { Pane, Line } from './stage.ts'
import { LookSample } from './sample.ts'
import { Board } from './board.ts'
import { History } from './history.ts'
import { translator } from './labels.ts'

const store = 'ultra:maker:pier:1'
function initial() {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(store)
  } catch {
    return fresh()
  }
  if (raw)
    try {
      return importFile(raw)
    } catch {
      return fresh()
    }
  return fresh()
}

/** @brief 编辑状态与当前显示的取景点。选中哪个格子不计作剧本修改。 */
export class Session {
  readonly board = new Board()
  readonly sample = new LookSample()
  readonly history = new History(initial())
  pane: Pane = 'story'
  target: Target = 'spawn'
  line: Line = 'hello'
  index = 0
  column = 2
  saved = false
  refresh: (full: boolean) => void = () => {}
  get draft() {
    return this.history.draft
  }
  get score() {
    return this.draft.waves[this.index]
  }
  get tr() {
    return translator(this.draft.locale)
  }

  persist() {
    try {
      localStorage.setItem(store, JSON.stringify(this.draft))
      this.saved = true
    } catch {
      this.saved = false
    }
  }
  private change(full: boolean) {
    this.sample.plain = false
    this.index = Math.min(this.index, this.draft.waves.length - 1)
    this.persist()
    this.refresh(full)
  }
  replace(draft: Draft) {
    this.history.replace(draft)
    this.board.reset()
    this.sample.speakerRule = 0
    this.sample.at.bubble = 1
    this.index = 0
    this.column = 2
    this.line = 'hello'
    this.pane = 'story'
    this.target = 'spawn'
    this.change(true)
  }
  edit(update: (d: Draft) => void, group?: string) {
    if (this.history.edit(update, group)) this.change(!group)
  }
  undo(redo = false) {
    if (this.history.move(redo)) this.change(true)
  }
}
