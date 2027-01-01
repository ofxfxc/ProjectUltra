/** @file 信号的来源和用途都导航到原来的编辑器。定位不创建新对象和历史。 */
import { openBackdrop } from '../backdrop/panel.ts'
import { openLineMusic } from '../music/panel.ts'
import { findRole } from '../../project/members.ts'
import { jumpChart } from '../chart/panel.ts'
import { openLogic } from '../logic/panel.ts'
import { openLens } from '../lens/panel.ts'
import { openSpeech } from '../speech/panel.ts'
import { el, select } from '../dom.ts'
import type { Session } from '../state.ts'
import type { RulePanel } from '../rules.ts'
import type { Port } from './catalog.ts'

export type Jump = (port: Port) => void
function focus(id: string) {
  const node = el(id)
  node.scrollIntoView({ block: 'center' })
  node.focus({ preventScroll: true })
}
function choose(id: string, value: string) {
  const node = select(id)
  if (!Array.from(node.options).some((v) => v.value === value)) return
  node.value = value
  node.dispatchEvent(new Event('change'))
}

/** @brief 结算表的角色与结局选择只是浏览状态，使用面板本身的切换逻辑。 */
export function wireNavigator(
  s: Session,
  rules: RulePanel,
  art: (slot: string, index: number) => void,
): Jump {
  return ({ key, at: a, write }) => {
    if (a.kind === 'chart') {
      jumpChart(s, a.wave, a.id)
      return
    }
    if (a.kind === 'motion') return art(a.slot, a.index)
    if (a.kind === 'act') {
      const action = findRole(s.draft, a.foe)?.actSet?.actions.find((x) => x.id === a.index)
      if (!action) return
      s.focusFoe(a.foe)
      rules.showLineup(s.battle)
      el<HTMLDetailsElement>('act-book').open = true
      el('act-actions').click()
      choose('act-entry', String(a.index))
      focus(write ? 'act-channel' : 'act-key-' + (action.tests?.findIndex((t) => t.key === key) ?? 0))
      return
    }
    if (a.kind === 'tactics') {
      const i = findRole(s.draft, a.foe)?.tactics?.rules.findIndex((r) => r.id === a.index) ?? 0
      rules.focus(a.foe, Math.max(0, i))
      focus('rule')
      return
    }
    if (a.kind === 'backdrop') {
      rules.showLineup(a.battle)
      el<HTMLDetailsElement>('lineups').open = true
      openBackdrop(s, a.layer)
      return
    }
    if (a.kind === 'mix') {
      rules.showLineup(a.battle)
      el<HTMLDetailsElement>('lineups').open = true
      openLineMusic(s, a.part)
      return
    }
    if (a.kind === 'payout') {
      rules.showLineup(a.battle)
      el<HTMLDetailsElement>('lineups').open = true
      el<HTMLDetailsElement>('settle').open = true
      choose('settle-who', a.foe ?? '')
      choose('settle-when', a.ending)
      focus('settle-letter')
      return
    }
    s.pane = 'map'
    if (
      a.kind === 'piece' ||
      a.kind === 'pose' ||
      a.kind === 'visible' ||
      a.kind === 'door' ||
      a.kind === 'speech'
    ) {
      if (!s.focusRoom(a.room, a.id)) return
      if (a.kind === 'speech')
        return openSpeech(s, { line: a.line, answer: a.answer, locale: s.draft.locale })
      focus('piece-list')
      return
    }
    if (!s.focusRoom(a.room)) return
    if (a.kind === 'lens') return openLens(s, a.id)
    if (a.kind === 'logic') return openLogic(s, a.id)
    if (a.kind === 'climate') {
      el<HTMLDetailsElement>('climate').open = true
      choose('sky-list', String(a.index))
      focus('sky-gate')
      return
    }
    if (a.kind === 'floor' || a.kind === 'plate') {
      const b = s.board.floor
      b.editing = true
      b.layer = a.kind === 'floor' ? key : 'base'
      if (a.kind === 'plate' && s.page.map.ground) {
        b.cursor = a.cell
        b.sample(s.page.map.ground, a.cell)
        b.tool = 'plate'
      }
      s.refresh(true)
      focus(a.kind === 'floor' ? 'floor-layer' : 'floor-channel')
    }
  }
}
