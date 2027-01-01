import type { Progress } from './progress.ts'
import type { Dialogue, Line, NPC, Verdict } from './model.ts'

interface Frame {
  lines: readonly Line[]
  index: number
  selected: number
}

/** @brief 只记录剧本位置，不将文案、选项或回调复制进存档。 */
export interface Cursor {
  npc: string
  path: [number, number][]
  waiting: boolean
}

/** @brief 用栈保存选项分支的返回位置，按访问顺序求值条件。 */
export class Conversation {
  private readonly stack: Frame[] = []
  private waiting = false
  private readonly npc: NPC
  private readonly progress: Progress

  /** @brief 跳过不满足条件的开场台词。 */
  constructor(npc: NPC, progress: Progress, restoring = false) {
    this.npc = npc
    this.progress = progress
    if (!restoring) this.begin()
  }
  get id() {
    return this.npc.id
  }
  get active() {
    return !!this.frame
  }
  get current() {
    return this.frame ? this.line : undefined
  }
  get selected() {
    return this.frame ? this.choice : undefined
  }
  begin() {
    this.stack.push({ lines: this.npc.lines, index: 0, selected: 0 })
    this.seek()
  }

  private get frame() {
    return this.stack[this.stack.length - 1]
  }
  private get line() {
    return this.frame.lines[this.frame.index]
  }
  private get choice() {
    return this.line.choices?.[this.frame.selected]
  }
  private get available() {
    return (this.line.choices ?? []).flatMap((choice, i) => (this.progress.allows(choice) ? [i] : []))
  }

  private get request() {
    return this.choice?.shop || this.choice?.encounter ? this.choice : this.line
  }

  /** @brief 遭遇期间暂停对白，等待外部处理战斗。 */
  get encounter() {
    return this.waiting ? this.request.encounter : undefined
  }

  /** @brief 正在使用的商店 ID。 */
  get shop() {
    return this.waiting ? this.request.shop : undefined
  }

  /** @brief 是否正在读一行对白。仅取游标状态，不计算选项条件。 */
  get speaking() {
    return !!this.frame && !this.waiting
  }

  /** @brief 对话结束或等待遭遇结果时返回 undefined。 */
  get dialogue(): Dialogue | undefined {
    if (!this.speaking) return
    const { speaker, text, voice, portrait, speed, scene, layout } = this.line
    const available = this.available
    return {
      speaker: speaker ?? this.npc.name,
      text,
      choices: available.map((i) => this.line.choices![i]),
      selected: Math.max(0, available.indexOf(this.frame.selected)),
      ...(voice !== undefined ? { voice } : {}),
      ...(portrait !== undefined ? { portrait } : {}),
      ...(scene !== undefined ? { scene } : {}),
      ...(layout !== undefined ? { layout } : {}),
      ...(speed !== undefined ? { speed } : {}),
    }
  }

  private seek() {
    while (this.frame) {
      if (!this.line) {
        this.stack.pop()
        if (this.frame) this.frame.index++
        continue
      }
      this.frame.selected = 0
      if (this.progress.allows(this.line)) {
        const available = this.available
        if (this.line.choices?.length && !available.length) {
          this.frame.index++
          continue
        }
        this.frame.selected = available[0] ?? 0
        if (!this.line.auto) return
        if (this.line.choices?.length) throw new RangeError('自动事件不能包含选项')
        if (this.request.encounter || this.request.shop) {
          this.waiting = true
          return
        }
        this.progress.apply(this.line)
      }
      this.frame.index++
    }
  }

  private advance(verdict?: Verdict) {
    const choice = this.choice
    this.progress.apply(this.line, verdict)
    if (choice) this.progress.apply(choice, verdict)
    if (choice?.lines?.length) this.stack.push({ lines: choice.lines, index: 0, selected: 0 })
    else this.frame.index++
    this.seek()
  }

  /** @brief 根据可见编号选择分支，存档仍使用原剧本下标。 */
  select(index: number) {
    if (!this.frame || this.waiting || !Number.isInteger(index)) return false
    const raw = this.available[index]
    if (raw === undefined) return false
    this.frame.selected = raw
    return true
  }

  /** @brief 移动光标，返回本次是否请求确认。分支由宿主在拦截器放行后提交。 */
  prepare(pressed: ReadonlySet<string>) {
    if (!this.frame || this.waiting) return
    const indices = this.available
    const count = indices.length
    if (this.line.choices?.length && !count) {
      this.frame.index++
      this.seek()
      return
    }
    if (count) {
      const next = pressed.has('down') || pressed.has('right')
      const prev = pressed.has('up') || pressed.has('left')
      const pos = Math.max(0, indices.indexOf(this.frame.selected))
      this.frame.selected = indices[(pos + Number(next) - Number(prev) + count) % count]
    }
    return pressed.has('ok')
  }

  /** @brief 仍指向本轮所选分支时，执行事件或挂起对白。 */
  confirm() {
    if (!this.frame || this.waiting) return
    if (this.request.encounter || this.request.shop) this.waiting = true
    else this.advance()
  }

  /** @brief 胜利时提交动作，失败时丢弃待提交动作并结束本次对话。 */
  resume(won: boolean, verdict: Verdict) {
    if (!this.encounter) return
    this.waiting = false
    if (won) this.advance(verdict)
    else this.stack.length = 0
  }

  /** @brief 关闭商店并推进到下一行。 */
  closeShop() {
    if (!this.shop) return false
    this.waiting = false
    this.advance()
    return true
  }

  /** @brief 保存各层台词及选项的序号。 */
  save(): Cursor | undefined {
    if (!this.frame) return
    const path = this.stack.map(({ index, selected }): [number, number] => [index, selected])
    return { npc: this.npc.id, path, waiting: this.waiting }
  }

  /** @brief 从当前安装的剧本重建分支，拒绝已失效的游标。 */
  static restore(npcs: readonly NPC[], progress: Progress, cursor: Cursor) {
    const { npc, path, waiting } = cursor
    const target = npcs.find((item) => item.id === npc)
    if (!target || !Array.isArray(path) || !path.length || typeof waiting !== 'boolean') return
    const script = new Conversation(target, progress, true)
    let lines = target.lines
    for (const pair of path) {
      if (!Array.isArray(pair) || pair.length !== 2) return
      const [index, selected] = pair
      if (!Number.isInteger(index) || !Number.isInteger(selected) || !lines[index]) return
      const choices = lines[index].choices
      if (selected < 0 || selected >= (choices?.length || 1)) return
      script.stack.push({ lines, index, selected })
      lines = choices?.[selected]?.lines ?? []
    }
    if (script.line.auto && !waiting) return
    if (!progress.allows(script.line) || (script.choice && !progress.allows(script.choice))) return
    if (waiting && !script.request.encounter && !script.request.shop) return
    script.waiting = waiting
    return script
  }
}
