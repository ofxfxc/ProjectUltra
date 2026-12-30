/** @file 取景时只改临时镜头清单。应用时整份交给房间历史，退出时不影响草稿。 */
import { freshLens, maxShots, type LensPlan, type Shot } from '../../project/lens/model.ts'
import { readLens } from '../../project/lens/read.ts'

type State = { plan: LensPlan; index: number }
const conditional = (s: Shot) => !!(s.zone || s.when)

/** @brief 先记录有效值，再移动游标。拖动、连续键入和滑条都可合并成一次撤销。 */
export class LensBook {
  private state: State
  private past: State[] = []
  private future: State[] = []
  private group?: string
  constructor(saved?: LensPlan) {
    this.state = { plan: saved ? readLens(saved) : freshLens(), index: saved ? 0 : 1 }
  }
  get plan() {
    return this.state.plan
  }
  get shots() {
    return this.plan.shots
  }
  get index() {
    return this.state.index
  }
  get shot() {
    return this.shots[this.index]
  }
  get full() {
    return this.shots.length >= maxShots
  }
  get canUndo() {
    return this.past.length > 0
  }
  get canRedo() {
    return this.future.length > 0
  }
  get canRemove() {
    return this.shots.length > 1 && (this.index > 0 || !conditional(this.shots[1]))
  }
  get gated() {
    return conditional(this.shot)
  }
  get preceding() {
    return this.shots[this.index ? this.index - 1 : this.shots.length - 1]
  }
  canMove(dir: -1 | 1) {
    const n = this.index + dir
    if (!this.shots[n]) return false
    if (!this.index || !n) return !conditional(this.shots[n || this.index])
    return true
  }
  split() {
    this.group = undefined
  }
  select(i: number) {
    if (!this.shots[i]) return false
    this.split()
    this.state = { plan: this.plan, index: i }
    return true
  }
  undo(redo = false) {
    const [from, to] = redo ? [this.future, this.past] : [this.past, this.future]
    const next = from.pop()
    if (!next) return false
    to.push(this.state)
    this.state = next
    this.split()
    return true
  }
  edit(change: (s: Shot, plan: LensPlan) => void, group?: string, index = this.index) {
    const next = structuredClone(this.plan)
    const s = next.shots[this.index]
    change(s, next)
    if (!s.when) delete s.unless
    if (!conditional(s)) delete s.lock
    const plan = readLens(next)
    if (JSON.stringify(plan) === JSON.stringify(this.plan)) return false
    if (!plan.shots[index]) throw RangeError('选择的镜头不存在')
    if (!group || group !== this.group) {
      if (this.past.length >= 80) this.past.shift()
      this.past.push(this.state)
    }
    this.future = []
    this.group = group
    this.state = { plan, index }
    return true
  }
  patch(patch: Partial<Shot>, group?: string) {
    return this.edit((shot) => Object.assign(shot, patch), group)
  }
  /** @brief 复制时保留触发条件，插入时使用独立标识，避免影响后续脚本引用。 */
  add(copy = true) {
    if (this.full) return false
    let n = 0
    while (this.shots.some((s) => s.id === 'view-' + n)) n++
    const index = this.index + 1
    const source = copy ? this.shot : freshLens().shots[0]
    return this.edit(
      (_, plan) => plan.shots.splice(index, 0, { ...structuredClone(source), id: 'view-' + n }),
      undefined,
      index,
    )
  }
  remove() {
    if (!this.canRemove) return false
    return this.edit(
      (_, plan) => plan.shots.splice(this.index, 1),
      undefined,
      Math.min(this.index, this.shots.length - 2),
    )
  }
  move(dir: 1 | -1) {
    if (!this.canMove(dir)) return false
    return this.edit(
      (s, plan) => {
        const rows = plan.shots
        rows[this.index] = rows[this.index + dir]
        rows[this.index + dir] = s
      },
      undefined,
      this.index + dir,
    )
  }
  /** @brief 应用入门机位时保留条件、镜头时长与脚本引用。 */
  preset(i: number) {
    const preset = freshLens().shots[i]
    if (!preset) return false
    const { id, duration, ease } = this.shot
    return this.patch({ ...preset, id, duration, ease })
  }
}
