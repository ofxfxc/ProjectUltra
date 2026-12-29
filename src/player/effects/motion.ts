import { allyEffect } from '../../engine/combat.ts'
import type { Encounter, Plan, Point } from '../../engine/index.ts'
import { glint, glow, outlined, type Ink } from '../paint.ts'

import { beat, playback } from '../../engine/encounter.ts'
export { beat }

/** @brief 记录一次血量变化，延迟层从 from 缓动到 value。 */
export interface Meter {
  from: number
  value: number
  start: number
}

/** @brief 每场遭遇独立持有的表现层快照，不写入逻辑状态或存档。 */
export interface Motion {
  pose: ReturnType<typeof playback>
  heroes: Meter[]
  foes: Meter[]
  mercy: Meter[]
  tp: Meter
  actor: number
  selected: number
  round: number
  turn: number
  opening: number
}

const states = new WeakMap<Encounter, Motion>()
const meter = (value: number): Meter => ({ from: value, value, start: -10 })

function track(m: Meter, value: number, time: number) {
  if (m.value === value) return
  m.from = m.value
  m.value = value
  m.start = time
}

/** @brief 获取当前遭遇的画面状态，同一模拟帧重复绘制不会重复触发变化。 */
export function motion(b: Encounter, time: number) {
  const { combat } = b
  const pose = playback(b)
  const actor = b.stage === 'timing' ? b.attacker : combat.actor
  let s = states.get(b)
  if (!s) {
    s = {
      pose,
      heroes: pose.heroes.map((h) => meter(h.hp)),
      foes: pose.foes.map((e) => meter(e.hp)),
      mercy: pose.foes.map((e) => meter(e.mercy)),
      tp: meter(pose.tp),
      actor,
      selected: time - 0.25,
      round: b.round,
      turn: time - 0.4,
      opening: time,
    }
    states.set(b, s)
  }
  if (actor !== s.actor) {
    s.actor = actor
    s.selected = time
  }
  if (s.round !== b.round) {
    s.round = b.round
    s.turn = time
  }
  s.pose = pose
  track(s.tp, pose.tp, time)
  s.heroes.forEach((m, i) => track(m, pose.heroes[i].hp, time))
  s.foes.forEach((m, i) => track(m, pose.foes[i].hp, time))
  s.mercy.forEach((m, i) => track(m, pose.foes[i].mercy, time))
  return s
}

/** @brief 插值显示血量或能量条，结算后的真实数值始终取自模型。 */
export function shown(m: Meter, time: number) {
  const k = Math.max(0, 1 - (time - m.start) / 0.42)
  return m.value + (m.from - m.value) * k * k
}

/** @brief 显示一次真实的血量变化，位置和颜色仅由状态差值决定。 */
export function numberPop(c: Ink, m: Meter, time: number, x: number, y: number) {
  const dt = time - m.start
  if (dt < 0 || dt > 0.92 || m.from === m.value) return
  c.save()
  const heal = m.value > m.from
  c.globalAlpha = Math.min(1, (0.92 - dt) * 4)
  outlined(
    c,
    (heal ? '+' : '') + (m.value - m.from),
    x,
    y - Math.sin(Math.min(dt / 0.64, 1) * Math.PI) * 15 - dt * 12,
    dt < 0.12 ? 30 : 24,
    heal ? '#77ff9c' : '#ff626e',
  )
  c.restore()
}

/** @brief 返回当前正在表演的行动。结算提前结束时忽略未执行的指令。 */
export function action(b: Encounter): Plan | undefined {
  if (b.stage !== 'log') return
  const index = Math.floor(b.elapsed / beat)
  return b.combat.results[index]?.plan
}

function strike(c: Ink, x: number, y: number, t: number, color: string, reverse: boolean) {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  if (reverse) c.scale(1, -1)
  c.globalAlpha = Math.min(1, 3 * (1 - t))
  const tip = Math.min(1, t * 3.3),
    tail = Math.max(0, t * 1.55 - 0.55)
  for (let j = 0; j < 56; j++) {
    const f = j / 55
    if (f < tail || f > tip) continue
    const w = Math.round(Math.sin(f * Math.PI) * 6 + 1)
    const u = Math.round(16 * f * f + f * 112) - 64,
      v = 55 - j * 2
    c.fillStyle = color
    c.fillRect(u - w * 2, v, 4 * w, 2)
    c.fillStyle = '#fff2d8'
    c.fillRect(u - w, v, 2 * w, 2)
  }
  c.restore()
}

/** @brief 绘制当前行动的斩击、魔法、治疗与饶恕粒子。 */
export function impact(c: Ink, b: Encounter, heroes: Point[], foes: Point[], colors: string[]) {
  const current = action(b)
  if (!current) return
  const { actor, command } = current
  const t = (b.elapsed % beat) / beat
  const from = heroes[actor]
  const kind = command.kind
  const skill = kind === 'magic' ? b.combat.party[actor].skills[command.index] : undefined
  const heal = kind === 'item' || (skill && allyEffect(skill.effect))
  const to = kind === 'defend' ? from : heal ? heroes[command.target] : foes[command.target]
  if (!from || !to) return
  const color =
    kind === 'act' || kind === 'spare' ? '#ffd955' : heal ? '#83ffac' : (colors[actor] ?? '#fff3fa')
  const { x, y } = to
  const result = b.combat.results[Math.floor(b.elapsed / beat)]
  if (result?.changes.some((change) => change.kind === 'dodge')) return
  if (kind === 'attack' && !b.lastQuality[actor]) {
    outlined(c, b.i18n.t('ui.miss'), x, y - t * 24, 24, '#d7c8ff')
    return
  }
  c.save()
  if (kind === 'magic' || kind === 'act') {
    for (let i = 7; i >= 0; i--) {
      const u = Math.min(1, Math.max(0, t * 2 - i * 0.06))
      const px = from.x + (x - from.x) * u,
        py = from.y + (y - from.y) * u - Math.sin(u * Math.PI) * 44
      glint(c, px, py, 8 - i, color)
    }
  }
  c.globalAlpha = Math.sin(Math.PI * t) * 0.7
  glow(c, x, y, 76, color)
  c.globalAlpha = 1
  if (kind === 'attack') strike(c, x, y, t, color, actor % 2 === 1)
  else if (kind === 'magic' && !heal) {
    strike(c, x, y, t, color, false)
    strike(c, x, y, t, color, true)
  }
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399 + (kind === 'magic' ? t * 2 : 0)
    const r = (10 + Math.sqrt(t) * ((i % 3) * 14 + 23)) * (heal || kind === 'defend' ? 0.57 : 1)
    const px = x + Math.cos(a) * r,
      py = y + Math.sin(a) * r - (heal ? 24 * t : 0)
    c.globalAlpha = 1 - t * t
    if (i % 3 === 0 || kind === 'spare') glint(c, px, py, 4 + (i % 3), color)
    else {
      c.fillStyle = color
      c.fillRect(Math.round(px), Math.round(py), i % 2 ? 3 : 6, 3)
    }
  }
  c.restore()
}

/** @brief 结算后为胜利、落败和换回合绘制过场。 */
export function transition(c: Ink, b: Encounter, state: Motion, time: number) {
  if (b.stage === 'won') {
    for (let i = 0; i < 56; i++) {
      const x = ((i * 379 + 23) % 768) + Math.sin(time * 3 + i) * 14
      const y = (i * i * 47 + b.elapsed * (45 + (i % 9) * 5)) % 270
      const color = ['#fed258', '#ff73bd', '#9ffff2'][i % 3]
      if (i % 5 === 0) glint(c, x, y, Math.round(5 + Math.sin(i + time * 4)), color)
      else {
        c.fillStyle = color
        c.fillRect(Math.round(x), Math.round(y), 4, 2 + (i % 5))
      }
    }
    glint(c, 440, 117, 10, '#ffcc52')
    glint(c, 669, 117, 10, '#ffcc52')
    outlined(c, b.i18n.t('ui.won'), 554, 117, 38, '#ffdc57')
  } else if (b.stage === 'lost') {
    c.fillStyle = '#16081c99'
    c.fillRect(0, 0, 768, 265)
    outlined(c, b.i18n.t('ui.defeat'), 384, 123, 38, '#ff596c')
  } else if (time - state.turn < 0.36) {
    const t = (time - state.turn) / 0.36
    c.save()
    c.globalAlpha = Math.sin(t * Math.PI) * 0.32
    c.fillStyle = '#c7b2ff'
    c.translate(Math.round(886 * t - 120), 0)
    c.transform(1, 0, -0.4, 1, 0, 0)
    c.fillRect(0, 0, 80, 265)
    c.fillRect(91, 0, 14, 265)
    c.restore()
  }
}
