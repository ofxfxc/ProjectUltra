/** @file 房间事件的局部历史。引用使用对象标识，复制和移动不依赖列表位置。 */
import { limits, newRule, type RoomRule, type Fact, type Order } from '../../project/logic/model.ts'
import { readRules } from '../../project/logic/read.ts'
import type { Channel } from '../../project/signals.ts'
import { Journal } from '../journal.ts'
import { identity } from '../rooms.ts'

type Frame = { rows: RoomRule[]; index: number }
type Section = 'tests' | 'actions'

/** @brief 本地编辑的每次提交都走与文件导入相同的验证。最后一条可以删除。 */
export class RuleBook extends Journal<Frame> {
  constructor(rows?: RoomRule[]) {
    super({ rows: rows?.length ? readRules(rows) : [], index: 0 })
  }
  get index() {
    return this.state.index
  }
  get rows() {
    return this.state.rows
  }
  get rule(): RoomRule | undefined {
    return this.rows[this.index]
  }
  get full() {
    return this.rows.length >= limits.rules
  }

  select(i: number) {
    if (!this.rows[i]) return false
    this.split()
    this.state = { rows: this.rows, index: i }
    return true
  }

  private write(next: RoomRule[], index: number, group?: string) {
    const rows = next.length ? readRules(next) : []
    if (JSON.stringify(rows) === JSON.stringify(this.rows)) return false
    return this.commit({ rows, index }, group)
  }

  add(copy: boolean, channel?: Channel) {
    if (this.full || (copy && !this.rule)) return false
    const row = copy ? structuredClone(this.rule!) : newRule(this.rows, channel)
    do {
      row.id = 'event-' + identity()
    } while (this.rows.some((r) => r.id === row.id))
    const rows = [...this.rows]
    const index = this.index + Number(!!this.rule)
    rows.splice(index, 0, row)
    return this.write(rows, index)
  }

  move(step: 1 | -1) {
    const index = this.index + step
    if (!this.rows[index]) return false
    const rows = [...this.rows]
    rows.splice(index, 0, ...rows.splice(this.index, 1))
    return this.write(rows, index)
  }

  remove() {
    if (!this.rule) return false
    const rows = [...this.rows]
    rows.splice(this.index, 1)
    return this.write(rows, Math.max(0, Math.min(this.index, rows.length - 1)))
  }

  edit(update: (rule: RoomRule) => void, group?: string) {
    if (!this.rule) return false
    const rows = [...this.rows]
    const r = (rows[this.index] = structuredClone(this.rule))
    update(r)
    if (!r.period && r.actions.some((a) => a.phase === 'pulse')) r.period = 1000
    return this.write(rows, this.index, group)
  }

  append(part: Fact | Order) {
    if (!this.rule) return false
    if ('phase' in part) {
      if (this.rule.actions.length >= limits.orders) return false
      return this.edit((r) => r.actions.push(part))
    }
    if (this.rule.tests.length >= limits.checks) return false
    return this.edit((r) => r.tests.push(part))
  }

  /** @brief 传入步长 0 表示删除，其余移动一行。保证动作与条件各有至少一项。 */
  arrange(section: Section, i: number, step: -1 | 0 | 1) {
    const rows = this.rule?.[section]
    if (!rows || rows.length < 2 || !rows[i] || !rows[i + step]) return false
    return this.edit((r) => {
      const group: (Fact | Order)[] = r[section]
      const [old] = group.splice(i, 1)
      if (step) group.splice(i + step, 0, old)
    })
  }
}
