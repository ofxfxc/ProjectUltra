/** @file 试战记录只读当次选择的快照，不驱动游戏。 */
import type { MoveDecision } from '../../engine/index.ts'
import type { Draft } from '../project/draft.ts'
import { cycleKey, moveKey } from '../project/reactions.ts'
import { el, setText } from './dom.ts'
import type { Session } from './state.ts'

/** @brief 停止试战后保留最近一轮。开始新一场、切换剧本或继续编辑时清除。 */
export class PickLog {
  private previous?: MoveDecision
  private source?: Draft
  private readonly root = el('pick-report')

  reset(draft?: Draft) {
    if (draft && this.source === draft) return
    this.previous = undefined
    this.source = undefined
    this.root.hidden = true
  }

  update(book: Session, decision?: MoveDecision) {
    const { draft, tr } = book
    const table = draft.tactics
    if (!table || !decision || decision === this.previous) return
    this.previous = decision
    this.source = draft
    const label = (id: string) => {
      const rule = table.rules.find((r) => moveKey(r.id) === id)
      const wave = rule?.wave ?? table.fallback
      const action = typeof wave === 'number' ? tr('pattern') + ' ' + (wave + 1) : tr(`rule.${wave}`)
      const name = id === cycleKey ? tr('rule.fallback') : tr('rule.title') + ' ' + rule?.id
      return name + ' · ' + action
    }
    const chosen = decision.move ? label(decision.move) : tr('pick.skipped')
    setText(el('pick-last'), tr('pick.turn') + ' ' + (decision.round + 1) + ' → ' + chosen)
    const rows = decision.choices.map((c) => {
      const box = document.createElement('li')
      const reason = document.createElement('span')
      const selected = c.id === decision.move
      const caption = tr(`pick.${c.blocked ?? (selected ? 'won' : 'ready')}`)
      let extra = ''
      if (c.blocked === 'cooldown') extra = ' ' + c.cooldown
      else if (c.blocked === 'spent') extra = ' ' + c.used + '/' + c.limit
      else if (!c.blocked) extra = ' · ' + tr('rule.weight') + ' ' + c.weight
      setText(reason, caption + extra)
      box.dataset.move = c.id
      box.dataset.reason = c.blocked ?? (selected ? 'won' : 'ready')
      box.append(label(c.id), reason)
      return box
    })
    el('pick-list').replaceChildren(...rows)
    this.root.hidden = false
  }
}
