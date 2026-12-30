/** @file 邮局的战斗表演只占用本次遭遇的作用域。 */
import { Particles, type Encounter, type EnemyLife } from '../../engine/index.ts'
import { enemyPlacement } from '../../player/battle/formation.ts'
import { layers } from '../../player/layers.ts'
import { drawParticles } from '../../player/effects/particles.ts'
import { styles } from '../../player/styles.ts'
import { lanternRoom } from './window.ts'
import { Pixel } from '../../kit/art/pixel.ts'
import { gold, sky, pink, mint } from './figures.ts'

/** @brief 退件戳在场时，把奇数封信退回寄件人。退场会自动撤销整组规则。 */
export function returnToSender({ agent, battle: b, scope }: EnemyLife) {
  let flash = -1
  scope.on('timing:chart', ({ data }) => {
    if (data.battle !== b || agent.state.mercy >= 100) return
    data.pattern = { ...data.pattern, early: 0.53, spacing: [0.42, 0.36] }
    flash = -1
  })
  scope.on('timing:early', ({ data }) => {
    if (data.battle !== b || agent.state.mercy >= 100) return
    flash = (b.timing?.time ?? 0) + 0.11
    agent.memory.set('dry', b.round)
  })
  scope.on('timing:result', ({ data }) => {
    if (data.battle === b && data.quality === 1 && data.target === agent.index)
      agent.memory.set('exact', b.round)
  })
  styles.strike.patch(scope, (s, row) => {
    if (row.battle !== b || agent.state.mercy >= 100) return s
    const reverse = row.index % 2 === 0
    return {
      ...s,
      reverse,
      perfect: reverse ? pink : gold,
      ...(row.active && row.time < flash ? { empty: '#6e1533', muted: '#ff8da4' } : {}),
    }
  })
}

export function stagePost(b: Encounter) {
  const scope = b.scope
  const paper = new Particles(scope, { name: 'post/letters', seed: 818, capacity: 96 })
  layers.background.wrap(scope, ({ c, battle, time }, next) => {
    if (battle === b) lanternRoom(c, time, b.combat.agents[1].active)
    else next()
  })
  styles.formation.patch(scope, (p, { battle, index, count, shift }) =>
    battle === b && count === 2
      ? {
          ...p,
          scale: p.scale + 0.174 * shift,
          x: p.x + Math.round((index === 1 ? 22 : 0) * (1 - shift) + 25 * shift),
          y: p.y + Math.round((index === 1 ? -4 : 4) * shift),
        }
      : p,
  )
  layers.field.wrap(scope, ({ c, arena }, next) => {
    if (arena !== b.arena) return next()
    c.save()
    const p = new Pixel(c)
    const { left, right, top, bottom } = arena.box
    const w = right - left,
      h = bottom - top,
      x = (left + right) / 2,
      y = (top + bottom) / 2
    if ((arena.board.outline?.length ?? 0) >= 30) {
      for (let i = 0; i < 60; i++) {
        const q = (i * Math.PI) / 30
        const length = i % 5 ? 2 : i % 15 ? 6 : 10
        for (let j = 0; j < length; j++)
          p.rect(
            x + Math.cos(q) * (w / 2 - 7 - j) - 1,
            y + Math.sin(q) * (h / 2 - 7 - j) - 1,
            2,
            2,
            i % 5 ? '#2c1939' : '#6a3e59',
          )
      }
    } else if (arena.mode === 'gravity') {
      const b = arena.bullets.find((v) => v.kind === 'fold' && v.age < v.warning)
      if (b) {
        const phase = b.age / b.warning
        const base = Math.floor(bottom - 35 - 5 * phase)
        p.rect(left, bottom - 25, w, 25, phase < 0.65 ? '#310e1a' : '#63112d')
        p.rect(left, bottom - 26, w, 2, phase < 0.65 ? '#db3457' : pink)
        for (const d of [-1, 1]) {
          const ox = x + d * 15
          const color = phase < 0.65 ? gold : '#fff'
          for (let h = 0; h < 2; h++)
            for (let k = -5; k <= 5; k++) p.rect(ox + k, base + Math.abs(k) - 9 * h, 1, 3, color)
        }
      }
    } else {
      for (let j = 0; j < 2; j++) {
        const end = j === 0 ? left : right
        p.line(end, top + h * 0.29, x, y + 14, '#361a37')
        p.line(end, bottom, x, y - 5, '#211329')
      }
    }
    c.restore()
    next()
  })
  scope.on('action:cue', ({ data }) => {
    if (data.battle !== b || data.moment !== 'impact') return
    for (const change of data.result.changes) {
      if (change.side !== 'enemy' || !['mercy', 'spared', 'damage', 'frozen'].includes(change.kind))
        continue
      const ice = change.kind === 'frozen'
      const hit = change.kind === 'damage'
      const at = enemyPlacement(b, change.target)
      paper.burst(ice ? 26 : hit ? 17 : 10, (i, dice) => {
        const sign = i % 2 ? 1 : -1
        return {
          x: at.x + sign * at.scale * (12 + 34 * dice.roll()),
          y: at.y - 10 + 22 * dice.roll(),
          dx: sign * (36 + dice.roll() * 74),
          dy: -66 - 85 * dice.roll(),
          ay: hit ? 490 : 268,
          lifetime: 0.38 + dice.roll() * 0.46,
          spin: sign * 6,
          size: i % 4 ? 2 : 4,
          kind: i % 4 ? 'point' : 'star',
          color: ice ? sky : hit ? pink : i % 3 ? gold : mint,
        }
      })
    }
  })
  layers.impact.wrap(scope, ({ c, battle }, next) => {
    next()
    if (battle === b) drawParticles(c, paper)
  })
}
