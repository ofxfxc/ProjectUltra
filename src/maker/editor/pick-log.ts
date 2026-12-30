/** @file 试战记录只读当次选择的快照，不驱动游戏。 */
import { castRules, findRole, type Role } from '../project/members.ts'
import { wire } from '../project/fixtures.ts'
import { activeMove } from '../project/circuit.ts'
import { channels } from '../project/pieces.ts'
import { seriesTrack } from '../project/series.ts'
import { factChannel, signalFact, type Check } from '../project/tactics.ts'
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

  update(book: Session, agents?: readonly EnemyAgent[]) {
    if (!agents) return
    let latest: MoveDecision | undefined
    for (const { lastDecision: decision } of agents)
      if (decision && (!latest || decision.round > latest.round)) latest = decision
    if (!latest || latest === this.previous) return
    this.previous = latest
    const { draft, tr } = book
    this.source = draft
    const show = castRules(draft).some((r) => r.send || r.tests.some((c) => signalFact(c.fact)))
    el('pick-signals').hidden = !show
    if (show)
      setText(
        el('pick-channels'),
        channels
          .filter((c) => agents[0].memory.get(wire(c)) === true)
          .map(book.channel)
          .join(' · ') || '—',
      )
    const results: HTMLElement[] = []
    let heading = tr('pick.turn') + ' ' + (latest.round + 1)
    for (const agent of agents) {
      const decision = agent.lastDecision
      if (decision?.round !== latest.round) continue
      const role = findRole(draft, agent.id)
      if (!role) continue
      if (decision.pausedBy) {
        const line = document.createElement('li')
        line.className = 'pick-name'
        line.dataset.reason = 'paused'
        line.dataset.actor = agent.id
        const name = role.lines[draft.locale].moth.trim() || agent.id
        const cause = agent.combat.i18n.resolve(decision.pausedBy.name)
        setText(line, name + ' → ' + tr('pick.paused') + ' · ' + cause)
        results.push(line)
        continue
      }
      const { chosen, rows } = report(book, agent, role, decision)
      if (agents.length > 1) {
        const name = document.createElement('li')
        name.className = 'pick-name'
        name.dataset.actor = agent.id
        setText(
          name,
          agent.index + 1 + ' · ' + (role.lines[draft.locale].moth.trim() || '—') + ' → ' + chosen,
        )
        results.push(name)
      } else heading += ' → ' + chosen
      results.push(...rows)
    }
    setText(el('pick-last'), heading)
    el('pick-list').replaceChildren(...results)
    this.root.hidden = !results.length
  }
}

/** @brief 多名对手可以使用同号规则。展示时附上实际选招者。 */
function report(book: Session, agent: EnemyAgent, role: Role, decision: MoveDecision) {
  const tr = book.tr
  const table = role.tactics
  const label = (id: string) => {
    const rule = table?.rules.find((r) => moveKey(r.id) === id)
    const wave = rule?.wave ?? table?.fallback ?? 'cycle'
    const choice = decision.choices.find((c) => c.id === id)
    const step = choice?.used ?? 0
    const track = typeof wave === 'object' ? seriesTrack(wave, agent.id, rule?.id) : undefined
    const mark = track ? ' · ' + tr('series.step') + ' ' + (track.indexAt(step) + 1) + ' → ' : ''
    const part = typeof wave === 'object' ? track!.at(step) : wave
    const action =
      mark + (typeof part === 'number' ? tr('pattern') + ' ' + (part + 1) : tr(`rule.${part}`))
    const name = id === cycleKey ? tr('rule.fallback') : tr('rule.title') + ' ' + rule?.id
    return name + (track ? '' : ' · ') + action
  }
  const accepted = activeMove(agent, decision.round + 1)
  const chosen = accepted ? label(accepted) : tr('pick.skipped')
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
    box.dataset.actor = agent.id
    box.dataset.move = c.id
    box.dataset.reason = reasonKey
    box.append(label(c.id), reason)
    const rule = table?.rules.find((r) => moveKey(r.id) === c.id)
    if (rule && c.observations?.length) {
      const checklist = document.createElement('small')
      checklist.className = 'pick-facts'
      c.observations.forEach(({ value, matched }, i) => {
        const test = rule.tests[i]
        if (!test) return
        const item = document.createElement('span')
        item.dataset.match = String(matched)
        const op = { gte: '≥', lte: '≤', eq: '=' }[test.op]
        const actual = value === undefined ? '—' : String(value)
        setText(
          item,
          (matched ? '✓ ' : '× ') +
            explain(book, agent.id, test) +
            '  ' +
            actual +
            ' ' +
            op +
            ' ' +
            test.value,
        )
        checklist.append(item)
      })
      box.append(checklist)
    }
    return box
  })
  return { chosen, rows }
}

/** @brief 用选招快照中的数字解释当时的判定。只回查词条，不重新调用 when 或脚本。 */
function explain(s: Session, actor: string, test: Check) {
  const { tr, draft } = s
  const { fact, ref, who } = test
  if (signalFact(fact)) return tr('rule.read') + ' ' + s.channel(factChannel(fact))
  const subject = findRole(draft, who ?? actor)
  const named = subject && who ? subject.lines[draft.locale].moth + ' · ' : ''
  const set = subject?.actSet
  const word = !ref
    ? undefined
    : (fact === 'status' ? set?.statuses : set?.actions)?.find((r) => r.id === ref)?.name[draft.locale]
  return named + tr(`fact.${fact}`) + (word ? ' · ' + word : '')
}
