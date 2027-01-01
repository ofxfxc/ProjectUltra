import { visualEffects } from '../visuals.ts'
import { allyEffect } from '../../engine/combat.ts'
import { actionPose } from './windup.ts'
import type { Encounter, Point } from '../../engine/index.ts'
import { glint, glow, outlined, type Ink } from '../paint.ts'

import { beat, playback } from '../../engine/encounter.ts'
export { beat }

/** @brief 记录一次血量变化，延迟层从 from 缓动到 value。 */
export interface Meter {
  from: number
  value: number
  start: number
  /** @brief 变更一刻的实际绘制位置。from 保持上一个真实读数，供浮动数字计算差额。 */
  trailFrom?: number
  frontFrom?: number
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
  partySince: (number | undefined)[]
  enemySince: (number | undefined)[]
}

const states = new WeakMap<Encounter, Motion>()
const meter = (value: number): Meter => ({ from: value, value, start: -10 })

function track(m: Meter, value: number, time: number) {
  if (m.value === value) return
  const tail = shown(m, time)
  const head = shown(m, time, 'front')
  m.trailFrom = tail
  m.frontFrom = head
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
      partySince: [],
      enemySince: [],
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
  for (const [i, hero] of pose.heroes.entries()) {
    track((s.heroes[i] ??= meter(hero.hp)), hero.hp, time)
    s.partySince[i] = combat.party[i].reserve ? undefined : (s.partySince[i] ?? time)
  }
  for (const [i, foe] of pose.foes.entries()) {
    track((s.foes[i] ??= meter(foe.hp)), foe.hp, time)
    track((s.mercy[i] ??= meter(foe.mercy)), foe.mercy, time)
    s.enemySince[i] = combat.enemies[i].reserve ? undefined : (s.enemySince[i] ?? time)
  }
  return s
}

/** @brief 插值显示血量或能量条，结算后的真实数值始终取自模型。 */
export function shown(m: Meter, time: number, part: 'front' | 'trail' = 'trail') {
  const quick = part === 'front'
  const k = Math.max(0, 1 - Math.max(0, time - m.start) / (quick ? 0.13 : 0.42))
  const from = (quick ? m.frontFrom : m.trailFrom) ?? m.from
  return m.value + (from - m.value) * k * k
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
  const sample = actionPose(b)
  if (!sample) return
  const { reduceMotion: still, reduceFlashes: steady } = visualEffects(b.events, 'battle')
  const { result, age, progress } = sample
  const { actor, command } = result.plan
  const from = heroes[actor]
  if (!from) return
  const kind = command.kind
  const skill = kind === 'magic' ? b.combat.party[actor].skills[command.index] : undefined
  const heal = kind === 'item' || !!(skill && allyEffect(skill.effect))
  const points = kind === 'defend' || heal ? heroes : foes
  const side = points === heroes ? 'party' : 'enemy'
  const targets = new Set(result.changes.filter((c) => c.side === side).map((c) => c.target))
  if (!targets.size) targets.add(kind === 'defend' ? actor : command.target)
  const color =
    kind === 'act' || kind === 'spare' ? '#ffd955' : heal ? '#83ffac' : (colors[actor] ?? '#fff3fa')
  for (const target of targets) {
    const to = points[target]
    if (!to || result.changes.some((c) => c.kind === 'dodge' && c.side === side && c.target === target))
      continue
    const { x, y } = to
    const t = Math.max(0, progress - 1)
    if (kind === 'attack' && !b.lastQuality[actor]) {
      if (age >= 0) outlined(c, b.i18n.t('ui.miss'), x, y - t * 24, 24, '#d7c8ff')
      continue
    }
    if (!still && (kind === 'magic' || kind === 'act' || kind === 'item') && progress < 1.3) {
      for (let i = 7; i >= 0; i--) {
        const u = progress - i * 0.045
        if (u < 0 || u > 1) continue
        const px = from.x + (x - from.x) * u,
          py = from.y + (y - from.y) * u - Math.sin(u * Math.PI) * 44
        glint(c, px, py, 8 - i, color)
      }
    }
    if (age < 0) continue
    c.save()
    c.globalAlpha = Math.sin(Math.PI * t) * (steady ? 0.25 : 0.7)
    glow(c, x, y, 76, color)
    c.globalAlpha = 1
    if (kind === 'attack') strike(c, x, y, t, color, actor % 2 === 1)
    else if (kind === 'magic' && !heal) {
      strike(c, x, y, t, color, false)
      strike(c, x, y, t, color, true)
    }
    for (let i = 0; i < (still ? 5 : 13); i++) {
      const a = i * 2.399 + (kind === 'magic' ? t * 2 : 0)
      const r = still
        ? 19
        : (10 + Math.sqrt(t) * ((i % 3) * 14 + 23)) * (heal || kind === 'defend' ? 0.57 : 1)
      const px = x + Math.cos(a) * r,
        py = y + Math.sin(a) * r - (heal ? 24 * t : 0)
      c.globalAlpha = (1 - t * t) * (steady ? 0.66 : 1)
      if (i % 3 === 0 || kind === 'spare') glint(c, px, py, 4 + (i % 3), color)
      else {
        c.fillStyle = color
        c.fillRect(Math.round(px), Math.round(py), i % 2 ? 3 : 6, 3)
      }
    }
    c.restore()
  }
}

/** @brief 结算后为胜利、落败和换回合绘制过场。 */
export function transition(c: Ink, b: Encounter, state: Motion, time: number) {
  const { reduceMotion: still, reduceFlashes: steady } = visualEffects(b.events, 'battle')
  if (b.stage === 'won') {
    for (let i = 0; i < (still ? 0 : 56); i++) {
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
  } else if (!still && !steady && time - state.turn < 0.36) {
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
