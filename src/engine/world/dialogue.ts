import type { Dialogue, Line, NPC } from './model.ts'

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
  private readonly flags: Set<string>

  /** @brief 跳过不满足条件的开场台词。 */
  constructor(npc: NPC, flags: Set<string>) {
    this.npc = npc
    this.flags = flags
    this.stack.push({ lines: npc.lines, index: 0, selected: 0 })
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
  private get request() {
    return this.choice?.encounter ?? this.line.encounter
  }

  /** @brief 遭遇期间暂停对白，等待外部处理战斗。 */
  get encounter() {
    return this.waiting ? this.request : undefined
  }

  /** @brief 对话结束或等待遭遇结果时返回 undefined。 */
  get dialogue(): Dialogue | undefined {
    if (!this.frame || this.waiting) return
    const { speaker, text, choices = [] } = this.line
    return { speaker: speaker ?? this.npc.name, text, choices, selected: this.frame.selected }
  }

  private seek() {
    while (this.frame) {
      if (!this.line) {
        this.stack.pop()
        if (this.frame) this.frame.index++
        continue
      }
      this.frame.selected = 0
      const { requires, unless } = this.line
      if ((!requires || this.flags.has(requires)) && (!unless || !this.flags.has(unless))) return
      this.frame.index++
    }
  }

  private advance() {
    const choice = this.choice
    if (this.line.set) this.flags.add(this.line.set)
    if (choice?.set) this.flags.add(choice.set)
    if (choice?.lines?.length) this.stack.push({ lines: choice.lines, index: 0, selected: 0 })
    else this.frame.index++
    this.seek()
  }

  /** @brief 切换选项或确认。相反方向同时按下时选项保持不变。 */
  step(pressed: ReadonlySet<string>) {
    if (!this.frame || this.waiting) return
    const count = this.line.choices?.length ?? 0
    if (count) {
      const next = pressed.has('down') || pressed.has('right')
      const prev = pressed.has('up') || pressed.has('left')
      this.frame.selected = (this.frame.selected + Number(next) - Number(prev) + count) % count
    }
    if (!pressed.has('ok')) return
    if (this.request) this.waiting = true
    else this.advance()
  }

  /** @brief 胜利时提交动作，失败时丢弃待提交动作并结束本次对话。 */
  resume(won: boolean) {
    if (!this.waiting) return
    this.waiting = false
    if (won) this.advance()
    else this.stack.length = 0
  }

  /** @brief 保存各层台词及选项的序号。 */
  save(): Cursor | undefined {
    if (!this.frame) return
    const path = this.stack.map(({ index, selected }): [number, number] => [index, selected])
    return { npc: this.npc.id, path, waiting: this.waiting }
  }

  /** @brief 从当前安装的剧本重建分支，拒绝已失效的游标。 */
  static restore(npcs: readonly NPC[], flags: Set<string>, cursor: Cursor) {
    const { npc, path, waiting } = cursor
    const target = npcs.find((item) => item.id === npc)
    if (!target || !Array.isArray(path) || !path.length || typeof waiting !== 'boolean') return
    const script = new Conversation(target, flags)
    script.stack.length = 0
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
    if (waiting && !script.request) return
    script.waiting = waiting
    return script
  }
}
