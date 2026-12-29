import { balloon } from './speech.ts'
import type { Encounter, Game, Point } from '../engine/index.ts'
import { actionSymbol, commands } from './commands.ts'
import { drawArena } from './arena/view.ts'
import { frame, grid, stamp, text, glow, glint, type Ink } from './paint.ts'
import {
  action,
  beat,
  impact,
  motion,
  numberPop,
  shown,
  transition,
  type Motion,
} from './effects/motion.ts'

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

const cross = ['..##..', '..##..', '######', '######', '..##..', '..##..']
const star = ['..#..', '#####', '.###.', '.#.#.']
const arrow = ['##....', '####..', '######', '####..', '##....']

function gauges(c: Ink, b: Encounter, s: Motion, time: number) {
  const tp = b.combat.availableTP
  const color = tp === 100 ? '#ffdf4b' : '#ff8b2c'
  c.fillStyle = '#120b22'
  c.fillRect(10, 11, 79, 23)
  c.fillStyle = '#9264ed'
  c.fillRect(10, 11, 3, 23)
  text(c, 'TURN ' + String(b.round + 1).padStart(2, '0'), 20, 23, 16, '#dcc0ff', 'left', 65)
  const pulse = Math.max(0, 1 - (time - s.tp.start) * 3)
  text(c, 'TP', 36, 59, 24, color)
  text(c, tp + '%', 36, 80, 17, pulse ? '#ffd541' : '#fff')
  frame(c, 22, 96, 28, 150, '#af91ce', '#05030a', 2)
  const v = Math.round(shown(s.tp, time) * 1.4)
  const base = Math.round(b.combat.tp * 1.4)
  c.fillStyle = '#30203f'
  c.fillRect(27, 101, 18, 140)
  c.fillStyle = '#8542b0'
  c.fillRect(27, 241 - base, 18, base)
  c.fillStyle = color
  c.fillRect(27, 241 - v, 18, v)
  c.fillStyle = '#fff48c'
  c.fillRect(28, 241 - v, 4, v)
  for (let i = 1; i < 10; i++) {
    c.fillStyle = '#07040e'
    c.fillRect(26, 241 - i * 14, 20, 2)
    c.fillStyle = '#ac8ac9'
    c.fillRect(50, 241 - i * 14, i % 5 === 0 ? 9 : 4, 2)
  }
  if (v > 0) {
    c.fillStyle = '#fff'
    c.fillRect(25, 241 - v, 22, 2)
    if (pulse) glint(c, 36, 241 - v, 4 + 7 * pulse, color)
  }
}

function pad(c: Ink, x: number, y: number, color: string, active: boolean, time: number) {
  c.save()
  if (active) {
    c.globalAlpha = 0.35
    glow(c, x, y - 19, 54, color)
    c.globalAlpha = 1
  }
  for (let j = -4; j <= 4; j++) {
    const w = Math.round(Math.sqrt(25 - j * j) * 7)
    c.fillStyle = active ? color : '#110b20'
    c.fillRect(x - w, y + j * 2, 2 * w, 2)
    if (Math.abs(j) < 4) {
      c.fillStyle = '#07050f'
      c.fillRect(x - w + 5, y + j * 2, 2 * w - 10, 2)
    }
  }
  if (active) {
    stamp(c, arrow, x - 63 + Math.round(Math.sin(time * 7) * 3), y - 41, 3, color)
    for (let i = 0; i < 5; i++) {
      const rise = (time * 27 + i * 19) % 55
      const k = x + Math.round(32 * Math.sin(i * 2.3 + time * 0.65))
      c.globalAlpha = 0.75 * Math.sin((Math.PI * rise) / 55)
      glint(c, k, y - rise, 3, color)
    }
  }
  c.restore()
}

function partyCard(c: Ink, b: Encounter, s: Motion, skin: Skin, time: number, i: number) {
  const party = b.combat.party
  const hero = party[i]
  const w = Math.floor(768 / party.length)
  const x = i * w
  const right = x + w - 15
  const active = s.actor === i
  const hit = b.injuredParty.includes(i) && b.flash > 0
  const color = hit ? '#ff5e73' : !hero.hp ? '#a387b2' : (skin.colors[i] ?? '#f2fbff')
  const ink = active ? '#090613' : color
  const y = active ? 263 : 269
  const h = 326 - y
  frame(c, x, y, w, h, active || hit ? color : '#4b385d', active ? color : '#08050e', 3)
  // 头像和背板分层裁剪，选令时反相生命条并显示上方菱形。
  frame(c, x + 6, y + 6, 53, h - 12, active ? '#07050e' : color, '#100b1c', 2)
  c.save()
  c.beginPath()
  c.rect(x + 8, y + 8, 49, h - 16)
  c.clip()
  c.globalAlpha = 0.24
  c.fillStyle = color
  c.fillRect(x + 8, y + 8, 49, h - 16)
  c.globalAlpha = 0.12
  for (let j = -4; j < 9; j++) {
    c.fillStyle = color
    for (let k = 0; k < 16; k++) c.fillRect(x + 12 * j + 3 * k, y + 50 - k * 3, 5, 3)
  }
  c.globalAlpha = hero.hp ? 1 : 0.48
  skin.drawParty(c, i, x + 30, y + 72, time, hit ? 'hit' : 'idle')
  c.restore()
  const plan = b.combat.plans.find((p) => p.actor === i || p.helpers.includes(i))
  if (plan) actionSymbol(c, plan.command.kind, x + 66, y + 14, ink)
  const tx = x + (plan ? 84 : 66)
  text(c, b.i18n.resolve(hero.name), tx, y + 21, 20, ink, 'left', right - 111 - tx)
  text(c, 'HP', right - 81, y + 23, 14, ink, 'right')
  text(c, hero.hp + '/' + hero.maxHp, right, y + 22, 18, active ? '#080917' : '#fff', 'right', 76)
  c.fillStyle = active ? '#f8fbff' : '#53243c'
  c.fillRect(x + 66, 304, w - 81, 10)
  const length = (v: number) => Math.round(((w - 81) * v) / hero.maxHp)
  c.fillStyle = hit ? '#fffff5' : '#ff7a58'
  c.fillRect(x + 66, 304, length(shown(s.heroes[i], time)), 10)
  c.fillStyle = ink
  c.fillRect(x + 66, 304, length(hero.hp), 10)
  if (active) {
    const cx = x + Math.floor(w / 2)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = color
      c.fillRect(cx - 3 * j - 2, y - 8 + j * 2, 4 + 6 * j, 2)
    }
  }
}

function members(c: Ink, b: Encounter, s: Motion, time: number, skin: Skin): Point[] {
  const party = b.combat.party
  const performing = action(b)
  return party.map((hero, i) => {
    const color = skin.colors[i] ?? '#f2fbff'
    const active = i === s.actor
    const hit = b.injuredParty.includes(i) && b.flash > 0
    const attacking = performing?.actor === i && ['attack', 'magic'].includes(performing.command.kind)
    const pose = !hero.hp
      ? 'ko'
      : hit
        ? 'hit'
        : hero.defending
          ? 'guard'
          : attacking || (active && b.stage === 'timing')
            ? 'attack'
            : 'idle'
    const jump = b.stage === 'won' && hero.hp ? Math.max(0, Math.sin(b.elapsed * 7 - i * 0.9)) * 12 : 0
    const step = active ? 15 * Math.min(1, (time - s.selected) * 8) : 0
    const lunge = attacking ? 55 * Math.sin((Math.PI * (b.elapsed % beat)) / beat) : 0
    const enter = Math.max(0, 1 - (time - s.opening) * 4 - i * 0.12)
    const x = Math.round(
      (i === 1 ? 178 : 126) +
        step +
        lunge -
        (hit ? 8 + Math.sin(time * 96) * 4 : 0) -
        12 * enter * enter,
    )
    const y = Math.round(166 + (i - (party.length - 1) / 2) * 78)
    pad(c, x, y, color, active, time)
    if (attacking) {
      c.save()
      c.globalAlpha = 0.28
      skin.drawParty(c, i, x - Math.round(lunge * 0.53), y, time, pose)
      c.restore()
    }
    skin.drawParty(c, i, x, y - Math.round(jump), time, pose)
    if (hero.defending) {
      const ox = x + 34
      c.fillStyle = color
      for (let j = -5; j <= 5; j++) c.fillRect(ox - Math.abs(j) * 2, y - 35 + j * 5, 4, 5)
    }
    numberPop(c, s.heroes[i], time, x + 31, y - 48)
    return { x, y: y - 32 }
  })
}

function enemyLabel(
  c: Ink,
  b: Encounter,
  s: Motion,
  time: number,
  i: number,
  x: number,
  y: number,
  mini: boolean,
) {
  const e = b.combat.enemies[i]
  const ready = e.mercy >= 100
  const w = mini ? 31 : 56
  text(
    c,
    (e.tired ? 'Zz ' : '') + b.i18n.resolve(e.name),
    x,
    y,
    mini ? 15 : 18,
    ready ? '#ffe456' : e.tired ? '#62baff' : '#fff',
    'center',
    mini ? 102 : 168,
  )
  const base = y + 12
  const hpX = x - w - 12
  const mercyX = x + 6
  stamp(c, cross, hpX - 15, base, mini ? 1 : 2, '#79ee9c')
  frame(c, hpX, base, w, 10, '#040208', '#72263f')
  c.fillStyle = '#ffe3ab'
  c.fillRect(hpX + 2, base + 2, Math.round(((w - 4) * shown(s.foes[i], time)) / e.maxHp), 6)
  c.fillStyle = '#66f185'
  c.fillRect(hpX + 2, base + 2, Math.round(((w - 4) * e.hp) / e.maxHp), 6)
  stamp(c, star, mercyX - 12, base + 1, mini ? 1 : 2, '#ffda4a')
  frame(c, mercyX, base, w, 10, '#040208', '#5d492b')
  c.fillStyle = '#ffd751'
  c.fillRect(mercyX + 2, base + 2, Math.round(((w - 4) * shown(s.mercy[i], time)) / 100), 6)
  text(c, e.mercy + '%', mercyX + w + 3, base + 5, mini ? 12 : 14, '#ffe17d', 'left', mini ? 27 : 38)
}

function enemies(c: Ink, b: Encounter, s: Motion, time: number, skin: Skin): Point[] {
  const foes = b.combat.enemies
  const single = foes.length === 1
  const wave = b.stage === 'wave'
  return foes.map((e, i) => {
    const entrance = Math.max(0, 1 - (time - s.opening) * 4)
    const x = (single ? (wave ? 643 : 560) : wave ? 579 : 468) + Math.round(28 * entrance * entrance)
    const y = single ? 113 : Math.round(((i + 0.5) * 260) / foes.length)
    const at = { x, y }
    let opacity = 1
    if (!e.hp || e.spared) {
      if (b.stage !== 'log') return at
      const plans = b.lastPlans.slice(0, b.log.length)
      const last = plans
        .map(({ actor, command }) => {
          if (command.target !== i) return false
          if (e.spared) return command.kind === 'spare'
          if (command.kind === 'magic')
            return !!b.combat.party[actor].skills[command.index].effect.damage
          return command.kind === 'act' || command.kind === 'attack'
        })
        .lastIndexOf(true)
      if (last < 0) return at
      opacity = 1 - Math.min(1, Math.max(0, (b.elapsed - last * beat) * 2.6))
      if (!opacity) return at
    }
    const scale = single ? (wave ? 0.75 : 1) : wave ? 0.31 : foes.length < 3 ? 0.54 : 0.37
    const hit = Math.max(0, 1 - (time - s.foes[i].start) * 3)
    const dx = Math.round(Math.sin(time * 92) * hit * 7)
    c.save()
    c.globalAlpha = opacity * 0.26
    glow(c, x, y, 144 * scale, e.mercy === 100 ? '#f39723' : '#7737f5')
    c.globalAlpha = opacity
    c.translate(x + dx, y - Math.round((1 - opacity) * 32))
    c.scale(scale, scale)
    skin.drawEnemy(c, i, 0, 0, time + i, e.mercy, b)
    c.restore()
    const option = b.stage === 'target' ? b.options[b.cursor] : undefined
    if (option?.id === i && option.text === b.i18n.resolve(e.name)) {
      const shift = 7 + Math.round(3 * Math.cos(time * 7))
      const w = Math.round(128 * scale) + shift,
        h = Math.round(82 * scale)
      c.fillStyle = '#ffd64c'
      for (const a of [-1, 1])
        for (const v of [-1, 1]) {
          c.fillRect(x + a * w, y + v * h, -a * 13, -v * 3)
          c.fillRect(x + a * w, y + v * h, -a * 3, -v * 13)
        }
    }
    if (opacity === 1)
      enemyLabel(c, b, s, time, i, single ? x : wave ? 685 : 647, single ? 232 : y - 9, !single && wave)
    numberPop(c, s.foes[i], time, x + Math.round(85 * scale), Math.max(48, y - 36))
    return at
  })
}

/** @brief 渲染完整战斗帧，保持战斗模型不变。 */
export function drawBattle(c: Ink, b: Encounter, time: number, skin: Skin, story = false) {
  c.save()
  c.imageSmoothingEnabled = false
  c.fillStyle = '#000'
  c.fillRect(0, 0, 768, 432)
  ;(skin.background ?? grid)(c, time)
  const s = motion(b, time)
  c.save()
  c.beginPath()
  c.rect(0, 0, 768, 268)
  c.clip()
  gauges(c, b, s, time)
  const heroes = members(c, b, s, time, skin)
  const foes = enemies(c, b, s, time, skin)
  impact(c, b, heroes, foes, skin.colors)
  if (b.stage === 'speech') balloon(c, b, foes)
  if (b.stage === 'wave' && b.arena) drawArena(c, b.arena)
  transition(c, b, s, time)
  c.restore()
  b.combat.party.forEach((_, i) => partyCard(c, b, s, skin, time, i))
  commands(c, b, story)
  c.restore()
}
