/** @file 弹幕轨道的暂存与局部历史。所有修改共享导入校验，应用到剧本时只提交一次。 */
import {
  createChart,
  cuesLimit,
  newCue,
  type Chart,
  type Cue,
  type CueKind,
  type Source,
} from '../../../chart/model.ts'
import { readBacking, type WaveBacking } from '../../../chart/backing.ts'
import { readChart } from '../../../chart/read.ts'
import { Journal } from '../journal.ts'

type Frame = { chart: Chart; index: number; backing?: WaveBacking }
export type Problem = 'projectiles' | 'events' | 'cycle' | 'time' | 'dependent' | 'invalid' | 'limit'

/** @brief 查找当前轨道的子孙，防止作者换来源时产生循环。 */
function descendants(rows: readonly Cue[], id: string) {
  const disallowed = new Set([id])
  let size = 0
  while (size < disallowed.size) {
    size = disallowed.size
    for (const row of rows) if (row.when && disallowed.has(row.when.from)) disallowed.add(row.id)
  }
  return disallowed
}

/** @brief 反应轨按最早可能发生的时间排版。实际击破、擦弹的时间仍由物理场给出。 */
export function earliest(rows: readonly Cue[], cue: Cue): number {
  let ms = cue.at
  let next = cue.when
  for (let i = 0; i < rows.length && next; i++) {
    const base = rows.find((c) => c.id === next?.from)
    if (!base) break
    ms += base.at + (next.on === 'age' ? next.age : 0)
    next = base.when
  }
  return ms
}
/** @brief 导航和提示共用的静态排查。只标出确定无法启动的链，接触概率仍由实战决定。 */
export function unreachable(chart: Chart, c: Cue) {
  let row = c
  let at = 0
  for (let depth = 0; depth <= chart.cues.length; depth++) {
    if (!row.enabled || !row.chance) return 'noSource' as const
    at += row.at
    if (at >= chart.duration) return 'over' as const
    const src = row.when
    if (!src) return
    const parent = chart.cues.find((item) => item.id === src.from)
    if (parent?.kind !== 'fire') return 'noSource' as const
    if (src.on === 'age') {
      if (src.age > parent.life) return 'expired' as const
      at += src.age
    }
    row = parent
  }
  return 'noSource' as const
}
export function lastStart(c: Cue) {
  return c.kind === 'fire' ? c.interval * (c.repeat - 1) : 0
}
export function visibleSpan(c: Cue) {
  if (c.kind === 'frame') return c.duration
  return c.kind === 'fire' ? lastStart(c) + c.life : 0
}
export function snap(time: number, quantum: number, cap: number) {
  return Math.max(0, Math.min(Math.round(Math.round(time / quantum) * quantum), cap))
}

export class ChartBook extends Journal<Frame> {
  error?: Problem
  constructor(original?: Chart, id?: string, backing?: WaveBacking) {
    const chart = original ? readChart(original) : createChart()
    const index = chart.cues.findIndex((c) => c.id === id)
    super({ chart, index: Math.max(0, index), backing: backing && readBacking(backing) })
  }
  /** @brief 与轨道共用一次撤销，预演和导出都取当前快照。 */
  get backing() {
    return this.state.backing
  }
  get chart() {
    return this.state.chart
  }
  get index() {
    return this.state.index
  }
  get row(): Cue | undefined {
    return this.chart.cues[this.index]
  }
  get full() {
    return this.chart.cues.length >= cuesLimit
  }
  get minimum() {
    return Math.max(500, ...this.chart.cues.map((c) => c.at + 1))
  }
  get parents() {
    const blocked = descendants(this.chart.cues, this.row?.id ?? '')
    return this.chart.cues.filter((c) => c.kind === 'fire' && !blocked.has(c.id))
  }
  get used() {
    return this.chart.cues.filter((c) => c.when && c.when.from === this.row?.id)
  }
  select(index: number) {
    if (!this.chart.cues[index]) return false
    this.error = undefined
    this.split()
    this.state = { ...this.state, index }
    return true
  }
  override undo(redo = false) {
    this.error = undefined
    return super.undo(redo)
  }
  private deny(reason: Problem) {
    this.error = reason
    return false
  }
  private save(next: Chart, index = this.index, group?: string, settings = this.backing) {
    try {
      const chart = readChart(next)
      this.error = undefined
      const backing = settings === this.backing ? settings : settings && readBacking(settings)
      if (
        (backing === this.backing || JSON.stringify(backing) === JSON.stringify(this.backing)) &&
        JSON.stringify(chart) === JSON.stringify(this.chart)
      )
        return false
      return this.commit(
        { chart, backing, index: Math.min(index, Math.max(0, chart.cues.length - 1)) },
        group,
      )
    } catch (e) {
      const path = String(e)
      return this.deny(
        path.endsWith('.projectiles')
          ? 'projectiles'
          : path.endsWith('.events')
            ? 'events'
            : path.endsWith('.cycle')
              ? 'cycle'
              : path.endsWith('.at')
                ? 'time'
                : 'invalid',
      )
    }
  }
  replace(chart: Chart, index = 0, backing = this.backing) {
    return this.save(chart, index, undefined, backing)
  }
  setup(changes: Partial<Pick<Chart, 'duration' | 'grid' | 'credit'>>, group?: string) {
    return this.save({ ...this.chart, ...changes }, this.index, group)
  }
  update(edit: (c: Cue) => void, group?: string) {
    if (!this.row) return false
    const cues = this.chart.cues.slice()
    const next = structuredClone(this.row)
    edit(next)
    cues[this.index] = next
    return this.save({ ...this.chart, cues }, this.index, group)
  }
  add(kind: CueKind | 'copy', at: number, when?: Source) {
    if (this.full) return this.deny('limit')
    const rows = this.chart.cues.slice()
    const index = this.index + Number(!!this.row)
    const seed = newCue(kind === 'copy' ? 'fire' : kind, rows, Math.min(at, this.chart.duration - 1))
    const cue = kind === 'copy' && this.row ? { ...this.row, id: seed.id } : seed
    if (when) {
      cue.when = when
      if (cue.kind === 'fire' && kind !== 'copy') {
        cue.anchor = 'contact'
        cue.y = 50
        cue.repeat = 1
        cue.angle = 0
        cue.spread = 360
      }
    }
    rows.splice(index, 0, cue)
    return this.save({ ...this.chart, cues: rows }, index)
  }
  /** @brief 删除来源前先解除引用。只切换触发模式时，发射坐标回到战斗框，原始轨道保留。 */
  listen(source?: Source) {
    return this.update((c) => {
      if (source) {
        c.when = source
        return
      }
      delete c.when
      if (c.kind === 'fire') {
        if (c.anchor === 'contact') c.anchor = 'field'
        if (c.aim === 'heading') c.aim = 'fixed'
      }
    })
  }
  move(delta: -1 | 1) {
    const rows = this.chart.cues.slice()
    const to = this.index + delta
    if (!rows[to]) return false
    rows.splice(to, 0, ...rows.splice(this.index, 1))
    return this.save({ ...this.chart, cues: rows }, to)
  }
  remove() {
    if (!this.row) return false
    if (this.used.length) return this.deny('dependent')
    return this.save({ ...this.chart, cues: this.chart.cues.filter((_, i) => i !== this.index) })
  }
}
