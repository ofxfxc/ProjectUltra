import type { Arena, SoulMode } from '../../engine/index.ts'
import { glint, glow, type Ink } from '../paint.ts'

/** @brief 灵魂配色。不同能力还由盾、轨道、充能条等几何信息区分。 */
export const soulColors: Record<SoulMode, string> = {
  free: '#ff1d33',
  gravity: '#406aff',
  guard: '#29ef63',
  shot: '#ffef32',
  rail: '#d554ff',
  dash: '#ff872b',
  light: '#fff',
}

function drawRails(c: Ink, a: Arena) {
  const rails = a.soul.rails
  const point = (i: number) => rails.point(a.box, i, a.radius)
  c.strokeStyle = '#ac44e4'
  c.lineWidth = 2
  c.beginPath()
  if (rails.map) {
    for (const [i, j] of rails.map.edges) {
      const p = point(i),
        q = point(j)
      c.moveTo(p.x, p.y)
      c.lineTo(q.x, q.y)
    }
  } else {
    for (let i = 0; i < rails.lanes; i++) {
      const y = point(i).y
      c.moveTo(a.box.left, y)
      c.lineTo(a.box.right, y)
    }
  }
  c.stroke()
  if (rails.map)
    rails.map.nodes.forEach((_, i) => {
      const { x, y } = point(i)
      c.fillStyle = '#f2bbff'
      c.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6)
    })
}

/** @brief 战场底层的轨道、落脚边、格挡方向和冲刺时的相对运动参照。 */
export function drawUnderlay(c: Ink, a: Arena) {
  const { left, right, top, bottom } = a.box
  const p = a.soul.powers
  if (a.mode === 'rail') drawRails(c, a)
  if (a.mode === 'guard') {
    c.beginPath()
    c.strokeStyle = '#148845'
    c.lineWidth = 2
    for (let i = 0; i <= p.sides; i++) {
      const angle = ((i + 0.5) * 2 * Math.PI) / p.sides,
        r = 26 / Math.cos(Math.PI / p.sides)
      c.lineTo(a.x + Math.cos(angle) * r, a.y + Math.sin(angle) * r)
    }
    c.stroke()
  }
  if (a.mode === 'light' && p.light > 0) {
    glow(c, a.x, a.y, p.light, '#ffe99488')
    c.beginPath()
    c.arc(a.x, a.y, p.light, 0, Math.PI * 2)
    c.strokeStyle = '#fff88c'
    c.lineWidth = 2
    c.stroke()
  }
  if (a.mode === 'dash') {
    c.fillStyle = '#63382d'
    for (let i = 0; i < 20; i++) {
      const x = right - ((i * 73 + a.time * (174 + (i % 3) * 39)) % (right - left + 36))
      c.fillRect(
        Math.round(x),
        Math.round(top + ((i + 0.5) * (bottom - top)) / 20),
        18 + 12 * (i % 2),
        2,
      )
    }
  }
  if (a.mode === 'gravity') {
    const pull = a.soul.pull
    for (const p of a.soul.gravity.surfaces) {
      if (!p.active) continue
      c.save()
      c.translate(Math.round(p.x), Math.round(p.y))
      c.rotate({ down: 0, left: Math.PI / 2, up: Math.PI, right: -Math.PI / 2 }[p.pull ?? 'down'])
      const start = -Math.floor(p.length / 2)
      c.fillStyle = p.pull === pull ? '#5b46c0' : '#443465'
      c.fillRect(start, 0, p.length, 7)
      c.fillStyle = p.pull === pull ? '#b6fffe' : '#756a9e'
      c.fillRect(start, 0, p.length, 3)
      c.fillStyle = '#211a5d'
      for (let n = 4; n < p.length; n += 8) c.fillRect(start + n, 3, 2, 4)
      if (a.soul.gravity.support === p.id) {
        c.fillStyle = '#fff'
        c.fillRect(start, 0, p.length, 2)
      }
      c.restore()
    }
    c.fillStyle = soulColors.gravity
    if (pull === 'left' || pull === 'right')
      c.fillRect(pull === 'left' ? left : right - 3, top, 3, bottom - top)
    else c.fillRect(left, pull === 'up' ? top : bottom - 3, right - left, 3)
  }
}

/** @brief 主动技能的实时瞄准、状态反馈与冷却。 */
export function drawPowers(c: Ink, a: Arena) {
  const p = a.soul.powers
  const x = Math.round(a.x),
    y = Math.round(a.y)
  const color = soulColors[a.mode]
  c.save()
  if (a.mode === 'guard') {
    c.translate(x, y)
    c.rotate(p.guard)
    const half = Math.round(26 * Math.tan(Math.PI / p.sides))
    c.fillStyle = p.heldFor <= 0.14 ? '#fff' : '#28ff91'
    c.fillRect(23, -half, 7, half * 2)
    c.fillRect(20, -half + 3, 3, half * 2 - 6)
    c.fillStyle = '#0ca737'
    c.fillRect(25, -half + 3, 3, half * 2 - 6)
  } else if (a.mode === 'shot') {
    for (const shot of p.rounds) {
      if (shot.spent) continue
      const r = shot.radius
      c.fillStyle = color
      c.fillRect(Math.round(shot.x) - r, Math.round(shot.y) - r, r * 2, r * 2)
      if (shot.power > 1) glint(c, shot.x, shot.y, 12, '#ffb024')
    }
    if (p.charge > 0.05) {
      c.fillStyle = '#75591e'
      c.fillRect(x - 11, y + 13, 22, 3)
      c.fillStyle = color
      c.fillRect(x - 11, y + 13, Math.round(22 * p.charge), 3)
      if (p.charge >= 0.99) glint(c, x + 14, y, 5 + 2 * Math.cos(a.time * 23), color)
    }
  } else if (a.mode === 'dash') {
    if (p.bounce.active) {
      const z = p.bounce.height
      c.fillStyle = '#df6132'
      for (let v = -2; v <= 2; v++) {
        const w = 10 - Math.abs(v) * 2
        c.fillRect(x - w, y + v, 2 * w, 1)
      }
      c.fillStyle = '#ffce76'
      c.fillRect(x - 4, y - 1, 8, 2)
      for (let v = 6; v < z - 8; v += 6) c.fillRect(x - 1, y - v, 2, 2)
      for (let k = 0; k < Math.min(9, p.bounce.combo); k++) c.fillRect(x - 13 + k * 3, y + 7, 2, 3)
    } else if (p.dashing) {
      c.fillStyle = '#ff942c'
      for (let i = -3; i <= 3; i++) {
        const w = 55 - Math.abs(i) * 11
        c.fillRect(x - w, y + i * 3, w, 2)
      }
    }
    c.fillStyle = '#50312a'
    c.fillRect(x - 12, y + 13, 24, 3)
    c.fillStyle = p.charge ? '#ff952e' : p.cooldown ? '#ffc391' : '#fff'
    c.fillRect(x - 12, y + 13, Math.round(24 * (p.charge || p.recovery)), 3)
    if (p.charge >= 0.99) glint(c, x + 15, y, 5 + 2 * Math.cos(a.time * 24), '#ffb438')
  }
  c.restore()
}

/** @brief 训练与实战使用同一条、与操作方式相符的提示。 */
export function soulHint(a: Arena) {
  if (a.mode === 'dash' && a.soul.powers.hasPads) return 'soul.bounce'
  if (a.mode === 'gravity' && a.soul.gravity.surfaces.length) return 'soul.platform'
  return a.mode === 'dash' && a.soul.powers.dashControl === 'release' ? 'soul.charge' : 'soul.' + a.mode
}
