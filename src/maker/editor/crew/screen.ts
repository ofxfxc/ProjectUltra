/** @file 队伍试镜的画面和控件。在预览失效或对话框关闭时同时释放游戏和动画时钟。 */
import { createTheme } from '../../../kit/index.ts'
import { drawBattle } from '../../../player/index.ts'
import { motion } from '../../../player/effects/motion.ts'
import { battleTitle, lineups } from '../../project/lineups.ts'
import { button, el, input, options, select, setText } from '../dom.ts'
import { CrewTrial, type Rehearsal } from './trial.ts'
import type { Form } from './widgets.ts'
import type { Session } from '../state.ts'
const skin = createTheme()

/** @brief 预览面板按需绘制。只有用户按下演示时才以固定步长推进战斗。 */
export function crewScreen(s: Session, ui: Form, signal: AbortSignal) {
  const { tr, book: b } = ui
  const canvas = el<HTMLCanvasElement>('crew-stage')
  const c = canvas.getContext('2d')!
  const report = el('crew-report')
  const play = button('crew-play'),
    battle = select('crew-battle'),
    target = select('crew-target')
  const tp = select('crew-test-tp'),
    hp = select('crew-test-hp')
  const tired = input('crew-test-tired'),
    aim = input('crew-test-aim'),
    enemy = input('crew-test-enemy')
  const r: Rehearsal = {
    battle: s.battle,
    locale: ui.locale,
    hp: 100,
    target: 0,
    tired: false,
    aim: false,
    enemy: false,
  }
  const ids = lineups(s.draft).map((g) => g.id)
  let trial: CrewTrial | undefined,
    handle = 0
  function clear() {
    cancelAnimationFrame(handle)
    trial?.dispose()
    trial = undefined
  }
  function fail(e: unknown) {
    clear()
    c.clearRect(0, 0, canvas.width, canvas.height)
    play.disabled = true
    report.hidden = false
    setText(report, tr('crew.failure') + ' · ' + (e instanceof Error ? e.message : String(e)))
  }
  function draw(t: CrewTrial, time: number) {
    drawBattle(c, t.battle, time, skin)
  }
  function describe(t: CrewTrial) {
    const c = t.battle.combat
    const lines: string[] = []
    const result = t.forecast()
    play.disabled = !result
    if (b.tab === 'spell' && b.spell) {
      const name = b.name(b.seat, ui.locale) || '#' + (b.seat + 1)
      if (t.borrowed) lines.push(name + ' · ' + tr('crew.borrow'))
      if (!b.crew.members.slice(0, b.crew.count).some((m) => m.spells.includes(b.spell!.id)))
        lines.push(tr('crew.locked'))
      if (result) {
        lines.push('TP ' + t.available + ' → ' + result.tp)
        const party = b.spell.side === 'party'
        const rows = party ? result.party : result.enemies
        const initial = party ? c.party : c.enemies
        for (const [i, h] of rows.entries()) {
          if (i !== t.target && !b.spell.all) continue
          const bits = []
          if (h.hp !== initial[i].hp) bits.push('HP ' + initial[i].hp + ' → ' + h.hp)
          if ('mercy' in h && h.mercy !== c.enemies[i].mercy)
            bits.push(tr('actBook.spare') + ' ' + h.mercy + '%')
          if ('outcome' in h && h.outcome) bits.push(tr(`fact.${h.outcome}`))
          for (const a of h.statuses)
            if (!initial[i].statuses.some((from) => from.id === a.id))
              bits.push(t.battle.i18n.resolve(a.name) + (a.shield ? ' +' + a.shield : ''))
          if (bits.length) lines.push(t.targets[i] + ' · ' + bits.join(' / '))
        }
      } else if (t.cost > t.available)
        lines.push(tr('crew.short') + ' ' + (t.cost - t.available) + ' TP')
    }
    report.hidden = !lines.length
    setText(report, lines.join('　'))
  }
  function build() {
    clear()
    if (signal.aborted) return
    play.disabled = true
    report.hidden = false
    try {
      if (b.issue && b.tab === 'spell' && b.spell?.id === b.issue.id) {
        setText(report, tr(`crew.${b.issue.reason}`))
        return
      }
      r.locale = ui.locale
      const t = (trial = new CrewTrial(s.draft, b, r))
      options(
        target,
        t.targets.map((_, i) => String(i)),
        (_, i) => i + 1 + ' · ' + t.targets[i],
      )
      target.value = String(t.target)
      describe(t)
      // 首次绘制前走完入场时间，静帧也显示 TP 槽。
      motion(t.battle, 0)
      draw(t, 1.2)
    } catch (e) {
      fail(e)
    }
  }
  function update() {
    clear()
    play.disabled = true
    const spell = b.tab === 'spell' && b.spell
    el('crew-direct').hidden = !spell && !(b.tab === 'status' && b.status)
    el('crew-enemy-label').hidden = !!spell
    el('crew-tired-label').hidden = !spell || spell.side === 'party'
    el('crew-aim-label').hidden = !spell
    play.hidden = !spell
    handle = requestAnimationFrame(build)
  }
  function locale() {
    options(battle, ids, (id) => battleTitle(s.draft, id, ui.locale))
    battle.value = r.battle
  }
  options(tp, ['', ...Array.from({ length: 101 }, (_, i) => String(i))], (v) =>
    v ? v + '%' : tr('crew.arrival'),
  )
  options(hp, ['100', '75', '50', '25', '1'], (v) => v + '%')
  tired.checked = aim.checked = enemy.checked = false
  tp.onchange = () => {
    r.tp = tp.value === '' ? undefined : Number(tp.value)
    update()
  }
  hp.onchange = () => {
    r.hp = Number(hp.value)
    update()
  }
  target.onchange = () => {
    r.target = Number(target.value)
    update()
  }
  battle.onchange = () => {
    r.battle = battle.value
    r.target = 0
    update()
  }
  aim.onchange = () => {
    r.aim = aim.checked
    update()
  }
  enemy.onchange = () => {
    r.enemy = enemy.checked
    r.target = 0
    update()
  }
  tired.onchange = () => {
    r.tired = tired.checked
    update()
  }
  play.onclick = () => {
    const t = trial
    if (!t) return
    try {
      if (!t.play()) return
      play.disabled = true
      let last = performance.now(),
        elapsed = 0,
        delay = 0
      function frame(now: number) {
        if (trial !== t || !t || signal.aborted) return
        try {
          delay += Math.min(0.1, (now - last) / 1000)
          last = now
          while (delay >= 1 / 60) {
            if (!t.step()) {
              build()
              return
            }
            elapsed += 1 / 60
            delay -= 1 / 60
          }
          draw(t, 1.2 + elapsed)
          handle = requestAnimationFrame(frame)
        } catch (e) {
          fail(e)
        }
      }
      handle = requestAnimationFrame(frame)
    } catch (e) {
      fail(e)
    }
  }
  signal.addEventListener('abort', clear, { once: true })
  locale()
  return { update, locale }
}
