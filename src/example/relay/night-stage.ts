/** @file 探索与演示共用的接线台战场。画布帧率不影响粒子寿命、灯光触发和弹道。 */
import { Particles, type Encounter, type GameScope } from '../../engine/index.ts'
import { layer, Pixel, random } from '../../kit/art/pixel.ts'
import { drawParticles } from '../../player/effects/particles.ts'
import { layers } from '../../player/layers.ts'
import { type Ink } from '../../player/paint.ts'
import { foeAnchor } from '../../player/bubbles.ts'

let sky: HTMLCanvasElement | undefined
function coast(p: Pixel) {
  const r = random(317)
  const g = p.c.createLinearGradient(0, 0, 0, 136)
  g.addColorStop(0, '#03010c')
  g.addColorStop(0.56, '#110d31')
  g.addColorStop(0.69, '#2c1956')
  g.addColorStop(0.77, '#56255c')
  g.addColorStop(0.78, '#0c0a23')
  g.addColorStop(0.85, '#151039')
  g.addColorStop(1, '#050519')
  p.rect(0, 0, 384, 136, g)
  for (let i = 0; i < 208; i++) p.rect(r() * 384, r() * 85, 1, 1, r() < 0.06 ? '#8c80db' : '#332356')
  // 远岸防波堤、灯塔和带倒影的窗口。
  for (let k = 0; k < 2; k++) {
    for (let x = 0; x < 384; ) {
      const w = 3 + Math.floor(r() * 10),
        h = 3 + Math.floor(r() * (k ? 8 : 17))
      p.rect(x, 105 - h, w, h + 2, k ? '#0d091d' : '#271741')
      for (let i = 0; i < w; i += 3)
        if (r() < 0.33) {
          p.rect(x + i, 108 - h, 2, 1, r() < 0.65 ? '#8b4279' : '#a9675f')
          for (let j = 0; j < 8; j++) p.rect(x + i + 2 * r(), 107 + j * 2, 1 + 3 * r(), 1, '#4a2158')
        }
      x += w + Math.floor(r() * 6)
    }
  }
  for (let x = 3; x < 384; x += 26) {
    p.rect(x, 0, 1, 106, '#231841')
    p.rect(x + 2, 0, 1, 106, '#0c0824')
    p.line(x, 106, x + (x - 190) * 0.24, 136, '#2a2050')
  }
  for (let y = 7; y < 106; y += 18) {
    p.rect(0, y, 384, 1, '#1b1339')
    p.rect(0, y + 2, 384, 1, '#0c0921')
  }
  p.rect(0, 105, 384, 2, '#0c0a21')
  p.rect(0, 107, 384, 1, '#734174')
  for (const y of [109, 113, 119, 128]) p.rect(0, y, 384, 1, '#251943')
  // 两端悬吊的铜线，向中央下垂。
  for (const sign of [-1, 1]) {
    for (const h of [12, 20, 27]) {
      for (let i = 0; i <= 133; i++) {
        const x = sign < 0 ? i : 383 - i,
          y = h - Math.pow((i - 26) / 18, 2)
        p.rect(x, y, 1, 2, '#0b051c')
        if (i % 7 < 3) p.rect(x, y, 1, 1, '#342050')
      }
    }
  }
  for (let i = 0; i < 54; i++) {
    const x = i * 8
    p.rect(x, 0, 4, 2, '#53305d')
    if (i % 4 === 0) p.rect(x, 0, 4, 1, '#d6798b')
  }
  p.rect(269, 29, 115, 14, '#050517bf')
  p.rect(269, 94, 115, 14, '#050517bf')
}

function horizon(c: Ink, t: number, scarred: boolean) {
  sky ??= layer(coast, 768, 272)
  c.drawImage(sky, 0, 0)
  c.save()
  c.scale(2, 2)
  const p = new Pixel(c)
  for (let i = 0; i < 88; i++) {
    const x = (i * 139 + Math.floor(t * 18)) % 384
    const y = Math.round((i * 79 + t * (56 + (i % 7))) % 130)
    c.fillStyle = i % 6 ? '#7866c42f' : '#ac71d352'
    c.fillRect(x, y, 1, 2)
    c.fillRect(x - 1, y + 2, 1, 2)
  }
  // 示波器只占据舞台中段，给两端的状态留出纯色衬底。
  for (let x = 109; x < 192; x += 2) {
    const u = x - 122 - ((Math.floor(t * 30) % 112) - 24)
    const h = Math.round((scarred ? 14 : 8) * Math.exp(-u * u * 0.01) * Math.sin(u * 1.83))
    p.rect(x, 68 - Math.abs(h), 1, 2 * Math.abs(h) + 1, scarred ? '#e34e68' : '#476582')
    const r = (x * 79 + Math.floor(t * 16)) % 384
    p.rect(r, 110 + ((x * 7) % 23), 2 + (r % 3), 1, '#56418084')
  }
  c.restore()
}

/** @brief 监听命中演出而非提前读取行动结果，跳过回合时不会在下轮补播火花。 */
export function lightStage(owner: GameScope, b: Encounter) {
  const debris = new Particles(owner, { name: 'contacts', capacity: 88, seed: 317 })
  let broken = false
  owner.on('action:cue', ({ data: { battle, result, moment } }) => {
    if (battle !== b || (moment !== 'impact' && moment !== 'skip')) return
    for (const ev of result.changes) {
      if (ev.side !== 'enemy') continue
      const lost = ev.kind === 'defeated' || ev.kind === 'frozen'
      broken ||= lost
      if (moment === 'skip' || (!lost && ev.kind !== 'damage' && ev.kind !== 'spared')) continue
      const pos = foeAnchor(b.combat.enemies.length, ev.target)
      debris.burst(lost ? 32 : 12, (i, dice) => {
        const angle = dice.roll() * Math.PI * 2
        const v = 85 + dice.roll() * 160
        return {
          x: pos.x,
          y: pos.y,
          dx: v * Math.cos(angle),
          dy: v * Math.sin(angle) - 80,
          ay: 508,
          size: i % 3 === 0 ? 4 : 2,
          spin: i % 3 ? 3 : 0,
          kind: i % 3 ? 'point' : 'star',
          lifetime: 0.32 + dice.roll() * 0.57,
          color: ev.kind === 'frozen' ? '#98faff' : lost ? '#f74c7b' : ev.target ? '#50efd8' : '#ffc452',
        }
      })
    }
  })
  layers.background.wrap(owner, ({ battle, c, time }, next) => {
    if (battle !== b) return next()
    horizon(c, time, broken)
  })
  layers.impact.wrap(owner, ({ battle, c }, next) => {
    next()
    if (battle === b) drawParticles(c, debris)
  })
}
