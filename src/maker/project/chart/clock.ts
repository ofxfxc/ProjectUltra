/** @file 每份谱的独立时钟。主轨从演员的入场时间起算，子轨接收同一演员的真实弹体事件。 */
import { Dice, type Bullet, type Contact } from '../../../engine/index.ts'
import type { Chart, Cue } from './model.ts'
import { Queue, type Entry } from './queue.ts'
import { pointOf, type Impact } from './aim.ts'

interface Rule {
  cue: Cue
  index: number
  remaining: number
  dice: Dice
  seen?: WeakSet<Bullet>
}
interface Watch {
  timed: Rule[]
  contacts: Rule[]
}

/** @brief 同一演员和同一轨道在本轮具有独立的随机序列，增删其他人的攻击不会消耗本轨的抽样。 */
function generator(round: number, actor: string, tag: string) {
  let seed = round
  for (const s of actor + '/' + tag) seed = Math.imul(seed, 31) + s.charCodeAt(0)
  return new Dice(seed >>> 0)
}

export class ChartClock {
  private q = new Queue()
  private rules = new Map<string, Watch>()
  private duration: number
  private now = 0
  private next = 0

  constructor(chart: Chart, round: number, actor: string, lead: boolean) {
    this.duration = chart.duration
    for (const [index, cue] of chart.cues.entries()) {
      if (!cue.enabled || (!lead && (cue.kind === 'frame' || cue.kind === 'heart'))) continue
      const rule: Rule = {
        cue,
        index,
        remaining: cue.when?.limit ?? 1,
        dice: generator(round, actor, cue.id),
      }
      if (!cue.when) {
        this.schedule(rule, 0)
        continue
      }
      const { from, on } = cue.when
      let watch = this.rules.get(from)
      if (!watch) this.rules.set(from, (watch = { timed: [], contacts: [] }))
      if (on === 'age') watch.timed.push(rule)
      else watch.contacts.push(rule)
    }
    for (const group of this.rules.values())
      group.timed.sort((a, b) => a.cue.when!.age - b.cue.when!.age)
  }

  watch(key: string) {
    return this.rules.get(key)
  }
  /** @brief 每次激活最多抽一次。即使落空也占用触发上限，无法靠稠密擦弹反复重抽。 */
  private schedule(rule: Rule, base: number, impact?: Impact) {
    const { cue, index, dice } = rule
    if (!rule.remaining || base + cue.at >= this.duration - 1e-6) return false
    rule.remaining--
    if (!dice.chance(cue.chance / 100)) return false
    this.q.push({ cue, index, impact, at: base + cue.at, part: 0 })
    return true
  }
  /** @brief 同一次命中可以启动几条不同动作。例如先移除母弹，再分裂并发出战斗信号。 */
  touch(rows: readonly Rule[], e: Contact, b: Bullet) {
    for (const row of rows) {
      const condition = row.cue.when!
      if (!row.remaining || condition.on !== e.kind || row.seen?.has(b)) continue
      row.seen ??= new WeakSet()
      row.seen.add(b)
      if (this.schedule(row, this.next, pointOf(b)) && condition.consume) b.alive = false
    }
  }
  arm(cue: Cue, b: Bullet, rows: readonly Rule[], start = 0, born = this.now) {
    if (!b.alive) return
    for (let i = start; i < rows.length; i++) {
      const rule = rows[i]
      if (!rule.remaining) continue
      const at = born + rule.cue.when!.age
      if (at < this.duration) this.q.push({ at, cue, index: rule.index, part: i, fuse: b })
      return
    }
  }
  private ignite(e: Entry, b: Bullet) {
    if (!b.alive) return
    const rows = this.rules.get(e.cue.id)!.timed
    const age = rows[e.part].cue.when!.age
    let i = e.part
    const impact = pointOf(b)
    while (i < rows.length && rows[i].cue.when!.age === age) {
      const r = rows[i++]
      if (this.schedule(r, e.at, impact) && r.cue.when!.consume) b.alive = false
    }
    this.arm(e.cue, b, rows, i, e.at - age)
  }
  /** @brief 秒换成毫秒仅在边界进行。相邻组按计划时间推进，避免长期累积取整误差。 */
  step(time: number, dt: number, play: (e: Entry) => void) {
    this.now = time * 1000
    this.next = (time + dt) * 1000
    if (this.now >= this.duration - 1e-6) return
    for (let e = this.q.due(this.now); e; e = this.q.due(this.now)) {
      if (e.fuse) {
        this.ignite(e, e.fuse)
        continue
      }
      const c = e.cue
      if (c.kind === 'fire' && e.part + 1 < c.repeat && e.at + c.interval < this.duration) {
        this.q.push({ ...e, part: e.part + 1, at: e.at + c.interval })
      }
      play(e)
    }
  }
}
