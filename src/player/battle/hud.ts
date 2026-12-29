import type { Encounter } from '../../engine/index.ts'
import type { Skin } from '../battle.ts'
import { actionSymbol } from '../commands.ts'
import { shown, type Motion } from '../effects/motion.ts'
import { frame, glint, text, type Ink } from '../paint.ts'

/** @brief 竖条同时显示当前可用、已经预留和正在预览的 TP。 */
export function gauges(c: Ink, b: Encounter, s: Motion, time: number) {
  const tp = s.pose.tp
  const color = tp === 100 ? '#ffdf4b' : b.combat.darkness ? '#3295ff' : '#ff9228'
  const pulse = Math.max(0, 1 - (time - s.tp.start) * 3)
  const cost = b.stage === 'detail' || b.stage === 'target' ? (b.options[b.cursor]?.cost ?? 0) : 0
  text(c, 'TP', 36, 30, 24, color)
  text(c, tp === 100 ? 'MAX' : tp + '%', 36, 53, 18, tp === 100 || pulse ? '#ffd541' : '#fff')
  frame(c, 22, 70, 28, 170, '#8b7e9c', '#000', 2)
  const v = Math.round(shown(s.tp, time) * 1.6)
  const base = Math.round((b.stage === 'log' ? tp : b.combat.tp) * 1.6)
  c.fillStyle = '#2b2036'
  c.fillRect(27, 75, 18, 160)
  c.fillStyle = '#974fc2'
  c.fillRect(27, 235 - base, 18, base)
  c.fillStyle = color
  c.fillRect(27, 235 - v, 18, v)
  c.fillStyle = b.combat.darkness && tp < 100 ? '#8eeeff' : '#fff486'
  c.fillRect(27, 235 - v, 4, v)
  if (cost > 0) {
    c.save()
    c.globalAlpha = 0.66 + 0.23 * Math.sin(time * 9)
    const used = Math.round(cost * 1.6)
    c.fillStyle = tp < cost ? '#fa234b' : '#ffe18b'
    if (tp < cost) c.fillRect(27, 235 - used, 18, used)
    else c.fillRect(27, 235 - v, 18, Math.min(used, v))
    c.restore()
  }
  for (let i = 1; i < 10; i++) {
    c.fillStyle = '#000'
    c.fillRect(25, 235 - i * 16, 21, 2)
    c.fillStyle = '#a693b5'
    c.fillRect(50, 235 - i * 16, i % 5 === 0 ? 9 : 4, 2)
  }
  if (v > 0) {
    c.fillStyle = '#fff'
    c.fillRect(25, 235 - v, 22, 2)
    if (pulse) glint(c, 36, 235 - v, 4 + 7 * pulse, color)
  }
}

/** @brief 落在当前队员下方的图标带由指令层绘制。每个头像独立裁剪，选令不遮住手脚。 */
export function partyCard(c: Ink, b: Encounter, s: Motion, skin: Skin, time: number, i: number) {
  const party = b.combat.party
  const hero = { ...party[i], ...s.pose.heroes[i] }
  const w = Math.floor(768 / party.length)
  const x = i * w
  const right = x + w - 14
  const active = i === s.actor
  const picking = active && b.stage === 'command'
  const hit = b.injuredParty.includes(i) && b.flash > 0
  const color = hit ? '#ff5e73' : !hero.hp ? '#a387b2' : (skin.colors[i] ?? '#fff')
  const y = picking ? 237 : active ? 263 : 271
  const h = 326 - y
  c.fillStyle = hit ? '#360617' : '#000'
  c.fillRect(x, y, w, h)
  c.fillStyle = active || hit ? color : '#554060'
  c.fillRect(x, y, w, 3)
  if (active) {
    c.fillRect(x, y, 3, h)
    c.fillRect(x + w - 3, y, 3, h)
  }
  const center = picking ? y + 26 : y + Math.floor(h / 2) + 2
  c.save()
  c.beginPath()
  c.rect(x + 6, center - 21, 49, 42)
  c.clip()
  c.globalAlpha = hero.hp ? 1 : 0.55
  skin.drawParty(c, i, x + 31, center + 43, time, hit ? 'hit' : 'idle')
  c.restore()
  const plan = b.combat.plans.find((p) => p.actor === i || p.helpers.includes(i))
  const name = b.i18n.resolve(hero.name)
  const left = x + 63
  const target = b.stage === 'target' ? b.options[b.cursor] : undefined
  const marked =
    (target?.side === 'party' && target.id === i) ||
    b.intents.some((a) => a.wave !== undefined && (a.target === 'all' || a.target === i))
  const status = hero.statuses.length
    ? hero.statuses[Math.floor(time / 1.5) % hero.statuses.length]
    : undefined
  const label = !hero.hp
    ? b.i18n.t('ui.down') + (hero.down ? ' ' + hero.down : '')
    : status
      ? b.i18n.resolve(status.name) + ' ' + (status.shield ?? status.turns)
      : ''
  const nameWidth = right - left - 113
  text(c, name, left, center - (label || plan ? 8 : 0), 24, color, 'left', nameWidth)
  if (label)
    text(
      c,
      label,
      left,
      center + 13,
      15,
      status?.harmful || !hero.hp ? '#ff8577' : '#96fffe',
      'left',
      nameWidth,
    )
  else if (plan) actionSymbol(c, plan.command.kind, left + 1, center + 6, color)
  const hp = hero.hp === 0 ? '#ff4158' : hero.hp * 4 <= hero.maxHp ? '#fff200' : '#fff'
  text(c, 'HP', right - 84, center - 8, 14, color, 'right')
  text(c, hero.hp + '/' + hero.maxHp, right, center - 9, 18, hp, 'right', 78)
  const length = (v: number) => Math.round((106 * v) / hero.maxHp)
  c.fillStyle = '#772348'
  c.fillRect(right - 106, center + 4, 106, 10)
  c.fillStyle = hit ? '#fffff5' : '#ff9158'
  c.fillRect(right - 106, center + 4, length(shown(s.heroes[i], time)), 10)
  c.fillStyle = color
  c.fillRect(right - 106, center + 4, length(hero.hp), 10)
  if (marked) {
    const caption = b.i18n.t('ui.aim')
    c.fillStyle = '#000'
    c.fillRect(right - 71, y - 17, 76, 20)
    text(c, caption, right, y - 8, 16, Math.sin(time * 11) > 0 ? '#ff5c62' : '#fff', 'right', 68)
  }
}
