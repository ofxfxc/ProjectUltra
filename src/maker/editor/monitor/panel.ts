/** @file 可选的试玩断点。调试选项和历史分别归属于当前编辑器会话与一次试玩。 */
import type { Player } from '../../../player/index.ts'
import { channels, type Channel } from '../../project/signals.ts'
import { district } from '../../project/atlas.ts'
import { findRole } from '../../project/members.ts'
import { hasLineup } from '../../project/lineups.ts'
import { button, el, select, setText } from '../dom.ts'
import type { RulePanel } from '../rules.ts'
import type { Session } from '../state.ts'
import { jumpChart } from '../chart/panel.ts'
import { openLogic } from '../logic/panel.ts'
import { openLens } from '../lens/panel.ts'
import { Journal } from './journal.ts'
import { table } from './table.ts'
import { labelRow } from './format.ts'
import type { BreakOn, RecordRow } from './notes.ts'

export function monitor(s: Session, rules: RulePanel, signals: (key: Channel) => void) {
  const log = new Journal()
  const bar = el('trace-bar'),
    watch = select('trace-watch'),
    step = button('trace-step'),
    open = button('trace-open'),
    info = el('trace-result')
  let current: Player | undefined
  let replay: Player['waveRun']
  let release: (() => void) | undefined
  let draft: Session['draft'] | undefined
  let state = ''
  function visit(r: RecordRow) {
    if (r.kind === 'cue' && jumpChart(s, r.wave, r.cue)) return
    if (current) s.refresh(false)
    if (r.kind === 'stage' || r.kind === 'map') return signals(r.channel)
    if ('battle' in r && hasLineup(s.draft, r.battle)) {
      if (r.kind === 'look') {
        const id = Number(r.move.slice(5))
        if (findRole(s.draft, r.actor)?.tactics?.rules.some((row) => row.id === id)) {
          s.battle = r.battle
          s.focusFoe(r.actor)
          return rules.editLook(id)
        }
      }
      rules.showLineup(r.battle)
      el<HTMLDetailsElement>('lineups').open = true
      el('lineup').scrollIntoView({ block: 'center' })
      el('lineup').focus()
      return
    }
    const d = district(s.draft, r.room)
    if (!d) return
    s.pane = 'map'
    if (!s.focusRoom(r.room)) return
    if ('rule' in r && d.logic?.some((a) => a.id === r.rule)) {
      openLogic(s, r.rule)
      if (r.kind === 'heard') document.getElementById('logic-test-' + r.index + '-event')?.focus()
      return
    }
    if (r.kind === 'shot' && d.lens?.shots.some((a) => a.id === r.shot)) return openLens(s, r.shot)
    el('room-list').focus()
  }
  function render() {
    const p = current
    const frame = replay?.frames ?? p?.frames ?? 0
    const next = [watch.value, !!p, p?.paused, p?.paused ? frame : 0, log.version].join('/')
    if (next === state) return
    state = next
    const active = watch.value !== 'off'
    step.hidden = !p || !active || !!replay
    step.disabled = !p?.paused
    open.hidden = !active && !log.recent.length
    setText(el('trace-count'), String(log.recent.length))
    const stop = log.stopped
    info.hidden = !active || !p?.paused
    if (!info.hidden && p) {
      const hit = stop && stop.frame === frame
      const label = hit ? s.tr('log.hit') + ' · ' + labelRow(s, stop).text : s.tr('log.paused')
      setText(info, label + ' · ' + s.tr('log.frame') + ' ' + frame)
      info.dataset.frame = String(frame)
      info.toggleAttribute('data-hit', !!hit)
    }
  }
  function bind() {
    const p = current
    if (!p) return
    p.pauseOverlay = !replay && watch.value === 'off'
    if (watch.value === 'off') {
      release?.()
      release = undefined
    } else if (!release) {
      if (replay) {
        const run = replay
        const scope = run.arena.scope.fork()
        // WaveRun 在接触结算完才增加帧计数。面板和录像都以已完成的帧数为准。
        log.attach(
          undefined,
          scope,
          () => run.frames + 1,
          () => p.pauseAfterFrame(),
        )
        release = () => scope.dispose()
        return
      }
      release = p.extensions.forRole(p.mode === 'battle' ? 'trial' : 'story', (g, scope) =>
        log.attach(
          g,
          scope,
          () => p.frames,
          () => p.pauseAfterFrame(),
        ),
      )
    }
  }
  watch.onchange = () => {
    log.watch = watch.value === 'off' ? '' : (watch.value as BreakOn)
    bind()
    render()
  }
  step.onclick = () => {
    if (!current?.paused) return
    current.stepFrame()
    render()
  }
  open.onclick = () => {
    const p = current
    // 日志关窗后仍停在原断点。只释放日志占用的输入。
    const releaseInput = p?.input.lock()
    if (p) {
      p.pause(true)
      render()
    }
    try {
      table(s, log, !!p, visit, () => releaseInput?.())
    } catch (error) {
      releaseInput?.()
      throw error
    }
  }
  return {
    edit() {
      release?.()
      current = release = replay = undefined
      if (draft !== s.draft) {
        if (draft?.id !== s.draft.id) log.watch = ''
        const key = draft?.id === s.draft.id ? watch.value : 'off'
        draft = s.draft
        log.clear()
        const group = document.createElement('optgroup')
        group.label = s.tr('log.stop')
        for (const c of channels) group.append(new Option(s.channel(c), c))
        watch.replaceChildren(
          new Option(s.tr('log.off'), 'off'),
          new Option(s.tr('log.record'), ''),
          new Option(s.tr('log.any'), '*'),
          new Option(s.tr('log.heardStop'), 'heard'),
          new Option(s.tr('log.mark'), 'mark'),
          new Option(s.tr('log.lookStop'), 'look'),
          group,
        )
        watch.value = key
        state = ''
      }
      bar.hidden = !['map', 'battle', 'waves'].includes(s.pane) && !log.recent.length
      render()
    },
    reset() {
      release?.()
      current = release = replay = undefined
      log.clear()
      bar.hidden = true
    },
    update(p: Player) {
      if (current !== p || replay !== p.waveRun) {
        release?.()
        if (replay !== p.waveRun) log.clear()
        replay = p.waveRun
        release = undefined
        current = p
        bar.hidden = false
        bind()
        state = ''
        render()
      }
      if (release) render()
    },
  }
}
