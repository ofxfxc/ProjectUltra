/** @file 试战记录只读当次选择的快照，不驱动游戏。 */
import { wire } from '../project/fixtures.ts'
import { activeMove } from '../project/circuit.ts'
import { channels } from '../project/pieces.ts'
import { signalFact } from '../project/tactics.ts'
import type { EnemyAgent, MoveDecision } from '../../engine/index.ts'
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

  update(book: Session, agent?: EnemyAgent) {
    const decision = agent?.lastDecision
    const { draft, tr } = book
    const table = draft.tactics
    if (!table || !agent || !decision || decision === this.previous) return
    this.previous = decision
    this.source = draft
    const label = (id: string) => {
      const rule = table.rules.find((r) => moveKey(r.id) === id)
      const wave = rule?.wave ?? table.fallback
      const action = typeof wave === 'number' ? tr('pattern') + ' ' + (wave + 1) : tr(`rule.${wave}`)
      const name = id === cycleKey ? tr('rule.fallback') : tr('rule.title') + ' ' + rule?.id
      return name + ' · ' + action
    }
    const show = table.rules.some((r) => r.send || r.tests.some((c) => signalFact(c.fact)))
    el('pick-signals').hidden = !show
    if (show)
      setText(
        el('pick-channels'),
        channels.filter((c) => agent.memory.get(wire(c)) === true).join(' · ') || '—',
      )
    const accepted = activeMove(agent, decision.round + 1)
    const chosen = accepted ? label(accepted) : tr('pick.skipped')
    setText(el('pick-last'), tr('pick.turn') + ' ' + (decision.round + 1) + ' → ' + chosen)
    const rows = decision.choices.map((c) => {
      const box = document.createElement('li')
      const reason = document.createElement('span')
      const reasonKey =
        c.blocked ?? (c.id === accepted ? 'won' : c.id === decision.move ? 'cancelled' : 'ready')
      const caption = tr(`pick.${reasonKey}`)
      let extra = ''
      if (c.blocked === 'cooldown') extra = ' ' + c.cooldown
      else if (c.blocked === 'spent') extra = ' ' + c.used + '/' + c.limit
      else if (!c.blocked) extra = ' · ' + tr('rule.weight') + ' ' + c.weight
      setText(reason, caption + extra)
      box.dataset.move = c.id
      box.dataset.reason = reasonKey
      box.append(label(c.id), reason)
      return box
    })
    el('pick-list').replaceChildren(...rows)
    this.root.hidden = false
  }
}
