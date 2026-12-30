/** @file 试听与存入工程分离，连续音量编辑共用一次撤销。 */
import { arrangeLoop, sceneLoop, tempo } from '../../../player/index.ts'
import { sections, freshStem, type Stem, type Mix, type Section, type Song } from '../../project/mix.ts'
import { Journal } from '../journal.ts'

type Track = keyof typeof tempo
export const tracks = Object.keys(tempo) as Track[]
type Snapshot = { song: Track; mix: Mix; part: Section }
export type MusicSettings = { song?: Song; mix?: Mix }

/** @brief 试听实际合成乐谱。每个条件的预听值在对话框关闭时丢弃。 */
export class Mixing extends Journal<Snapshot> {
  private selected: Section
  solo = false
  readonly muted = new Set<Section>()
  constructor(entry: MusicSettings, battle: boolean, key: Section) {
    const song =
      !entry.song || entry.song === 'auto' || entry.song === 'off'
        ? battle
          ? 'battle'
          : 'world'
        : entry.song
    super({ song, part: key, mix: structuredClone(entry.mix ?? {}) })
    this.selected = key
  }
  get part() {
    return this.selected
  }
  get song() {
    return this.state.song
  }
  get row() {
    return this.state.mix[this.part] ?? freshStem()
  }
  has(part: Section) {
    return !!this.state.mix[part]
  }
  get score() {
    return sceneLoop(this.song)
  }
  level(part: Section) {
    const row = this.state.mix[part]
    return !row ? 100 : row.tests.length && this.muted.has(part) ? row.rest : row.level
  }
  listen() {
    const levels = Object.fromEntries(
      sections
        .filter((k) => Object.hasOwn(this.score.mix, k))
        .map((k) => [k, this.solo && this.part !== k ? 0 : this.level(k) / 100]),
    )
    return arrangeLoop(this.score, levels)
  }
  select(part: Section) {
    this.selected = part
    this.split()
  }
  /** @brief 浏览其他声部不修改历史。撤销与重做选中发生变动的声部。 */
  override undo(redo = false) {
    const affected = this.state.part
    if (!super.undo(redo)) return false
    this.selected = redo ? this.state.part : affected
    return true
  }
  choose(song: Track) {
    if (song !== this.song && tracks.includes(song))
      this.commit({ ...this.state, part: this.part, song })
  }
  edit(update?: (row: Stem) => void, id?: string) {
    const data = structuredClone(this.state.mix)
    if (!update) {
      delete data[this.part]
      this.muted.delete(this.part)
    } else {
      const row = (data[this.part] ??= freshStem())
      update(row)
      if (!row.tests.length) this.muted.delete(this.part)
    }
    if (JSON.stringify(data) !== JSON.stringify(this.state.mix))
      this.commit({ ...this.state, part: this.part, mix: data }, id)
  }
  /** @brief 同一次应用一起更换曲目与声部，试听独奏不保存。 */
  save(entry: MusicSettings) {
    entry.song = this.song
    if (Object.keys(this.state.mix).length) entry.mix = structuredClone(this.state.mix)
    else delete entry.mix
  }
}
