import type { Encounter, Game } from '../engine/index.ts'
import { commands } from './commands.ts'
import { frame, grid, stamp, text, drawArena, type Ink } from './paint.ts'

/** @brief 可替换的美术接口。默认战斗布局用于 1 至 3 名队员和 1 至 3 个敌人。 */
export interface Skin {
  colors: string[]
  drawParty(
    c: Ink,
    i: number,
    x: number,
    y: number,
    time: number,
    pose: 'idle' | 'guard' | 'hit' | 'attack' | 'ko' | 'walk',
  ): void
  drawEnemy(
    c: Ink,
    i: number,
    x: number,
    y: number,
    time: number,
    mercy: number,
    encounter: Encounter,
  ): void
  drawMap(c: Ink, game: Game, time: number): void
  background?(c: Ink, time: number): void
}

function gauges(c: Ink, b: Encounter) {
  const tp = b.combat.availableTP
  text(c, 'TURN ' + String(b.round + 1).padStart(2, '0'), 18, 20, 15, '#c0a9ed', 'left')
  text(c, 'TP', 34, 61, 20, '#ff982d')
  text(c, tp + '%', 34, 81, 17)
  frame(c, 24, 96, 20, 144, '#fff', '#2b1e3b', 2)
  c.fillStyle = '#ff892e'
  const h = Math.round(tp * 1.4)
  c.fillRect(26, 238 - h, 16, h)
  c.fillStyle = '#04030b'
  for (let i = 1; i < 10; i++) c.fillRect(26, 238 - i * 14, 16, 2)
}

function members(c: Ink, b: Encounter, time: number, skin: Skin) {
  const combat = b.combat
  const n = combat.party.length,
    width = Math.floor(768 / n)
  combat.party.forEach((hero, i) => {
    const color = skin.colors[i] ?? '#f2fbff'
    const active = i === combat.actor || (b.stage === 'timing' && i === b.attacker)
    const hit = b.injured === i && b.flash > 0
    const pose =
      hero.hp === 0
        ? 'ko'
        : hit
          ? 'hit'
          : hero.defending
            ? 'guard'
            : b.stage === 'timing' && active
              ? 'attack'
              : 'idle'
    const x = (i === 1 ? 180 : 128) + (active ? 12 : 0) + (hit ? -5 : 0)
    const y = Math.round(166 + (i - (n - 1) / 2) * 78)
    c.fillStyle = '#04030b'
    c.beginPath()
    c.ellipse(x, y, 36, 6, 0, 0, 2 * Math.PI)
    c.fill()
    if (active) {
      c.strokeStyle = color
      c.lineWidth = 2
      c.stroke()
      stamp(
        c,
        ['#....', '###..', '#####', '###..', '#....'],
        x - 59 + Math.sin(time * 5) * 3,
        y - 43,
        3,
        color,
      )
    }
    skin.drawParty(c, i, x, y, time, pose)
    const left = i * width
    const w = i === n - 1 ? 768 - left : width
    frame(
      c,
      left,
      268,
      w,
      58,
      hit ? '#ff4a67' : active ? color : '#484059',
      active ? color : '#080710',
      3,
    )
    const ink = active ? '#050610' : color
    const right = left + w - 16
    c.save()
    c.beginPath()
    c.rect(left + 4, 272, 54, 49)
    c.clip()
    skin.drawParty(c, i, left + 30, 339, 0, 'idle')
    c.restore()
    text(c, hero.name, left + 64, 289, 18, ink, 'left', 62)
    text(c, 'HP', right - 83, 292, 13, ink, 'right')
    text(c, hero.hp + '/' + hero.maxHp, right, 291, 18, active ? '#080917' : '#fff', 'right')
    c.fillStyle = active ? '#f0f8fe' : '#522137'
    c.fillRect(left + 64, 306, w - 80, 8)
    c.fillStyle = ink
    c.fillRect(left + 64, 306, Math.round(((w - 80) * hero.hp) / hero.maxHp), 8)
  })
}

function enemies(c: Ink, b: Encounter, time: number, skin: Skin) {
  const enemies = b.combat.enemies
  const wave = b.stage === 'wave'
  enemies.forEach((enemy, i) => {
    if (!enemy.hp || enemy.spared) return
    const single = enemies.length === 1
    const x = wave ? 646 : single ? 564 : 609 - (i % 2) * 164
    const y = single ? 117 : Math.floor(((i + 0.5) * 254) / enemies.length)
    c.save()
    c.translate(x, y)
    const scale = single ? (wave ? 0.78 : 1) : wave ? 0.35 : 0.48
    c.scale(scale, scale)
    skin.drawEnemy(c, i, 0, 0, time + i, enemy.mercy, b)
    c.restore()
    const bottom = single ? 238 : y + 52
    const center = single || wave ? x : x + (i % 2 ? 141 : -141)
    const row = single ? bottom : wave ? y + 44 : bottom - 62
    text(c, enemy.name, center, row - 7, 16, enemy.mercy >= 100 ? '#ffff45' : 'white')
    const w = 70
    frame(c, center - w - 5, row + 8, w, 8, '#0a0611', '#723148', 1)
    c.fillStyle = '#63ef87'
    c.fillRect(center - w - 4, row + 9, Math.round(((w - 2) * enemy.hp) / enemy.maxHp), 6)
    frame(c, center + 5, row + 8, w, 8, '#0a0611', '#51452e', 1)
    c.fillStyle = '#ffda4f'
    c.fillRect(center + 6, row + 9, Math.round(((w - 2) * enemy.mercy) / 100), 6)
    text(c, 'HP', center - w - 9, row + 13, 12, '#78ffa0', 'right')
    text(c, enemy.mercy + '%', center + w + 8, row + 13, 12, '#ffdf61', 'left')
  })
}

/** @brief 渲染完整战斗帧，保持战斗模型不变。 */
export function drawBattle(c: Ink, b: Encounter, time: number, skin: Skin, story = false) {
  c.fillStyle = '#000'
  c.fillRect(0, 0, 768, 432)
  ;(skin.background ?? grid)(c, time)
  gauges(c, b)
  members(c, b, time, skin)
  enemies(c, b, time, skin)
  if (b.stage === 'wave' && b.arena) drawArena(c, b.arena)
  commands(c, b, story)
}
