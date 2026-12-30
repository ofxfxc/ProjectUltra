import { layers } from '../layers.ts'
import { memberInk } from './colors.ts'
import { partyBand, type Encounter } from '../../engine/index.ts'
import type { Skin } from '../battle.ts'
import { actionSymbol } from '../commands.ts'
import { shown, type Motion } from '../effects/motion.ts'
import { text, type Ink } from '../paint.ts'

/** @brief 当前页的在场成员及对应的面板像素范围，换阵或选中远端队友时与指令、点击区域一同更新。 */
export function partyCards(b: Encounter, actor = b.combat.actor) {
  const slots = b.combat.fielded
  const target = b.stage === 'target' ? b.options[b.cursor] : undefined
  const active = slots.indexOf(actor)
  const focus = target?.side === 'party' ? slots.indexOf(target.id) : active
  return slots
    .map((index, rank) => ({
      index,
      ...partyBand(rank, slots.length, b.stage === 'command' ? active : -1, focus),
    }))
    .filter((band) => band.w)
}

/** @brief 落在当前队员下方的图标带由指令层绘制。每个头像独立裁剪，选令不遮住手脚。 */
export function partyCard(
  c: Ink,
  b: Encounter,
  s: Motion,
  skin: Skin,
  time: number,
  i: number,
  band: { x: number; w: number },
) {
  const party = b.combat.party
  const hero = { ...party[i], ...s.pose.heroes[i] }
  const { x, w } = band
  const compact = w < 224
  const right = x + w - (compact ? 10 : 14)
  const active = i === s.actor
  const picking = active && b.stage === 'command'
  const hit = b.injuredParty.includes(i) && b.flash > 0
  const color = hit ? '#ff5e73' : !hero.hp ? '#a387b2' : (memberInk(skin, i) ?? '#fff')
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
      ? b.i18n.resolve(status.name) + ' ' + (status.shield || (status.sustain ? '∞' : status.turns))
      : ''
  const hp = hero.hp === 0 ? '#ff4158' : hero.hp * 4 <= hero.maxHp ? '#fff200' : '#fff'
  const life = hero.hp + '/' + hero.maxHp
  const statusInk = status?.harmful || !hero.hp ? '#ff8577' : '#96fffe'
  const width = compact ? w - 20 : w <= 256 ? 94 : 106
  if (compact) {
    const cx = x + 10
    const available = w - 20
    const showStatus = label && (w >= 150 || Math.floor(time / 1.5) % 2 === 1)
    const icon = plan && !showStatus
    text(c, name, cx, center - 15, 18, color, 'left', available - (icon ? 20 : 0))
    if (icon) actionSymbol(c, plan.command.kind, right - 14, center - 21, color)
    if (showStatus)
      text(c, label, cx, center + 4, 15, statusInk, 'left', w >= 150 ? available - 73 : available)
    if (!showStatus || w >= 150)
      text(c, life, right, center + 4, 16, hp, 'right', w >= 150 ? 70 : available)
  } else {
    c.save()
    c.beginPath()
    c.rect(x + 6, center - 21, 49, 42)
    c.clip()
    c.globalAlpha = hero.hp ? 1 : 0.55
    const pose = hit ? 'hit' : 'idle'
    layers.sprite.draw(
      b.events,
      { c, battle: b, time, place: 'card', index: i, x: x + 31, y: center + 43, pose },
      () => skin.drawParty(c, i, x + 31, center + 43, time, pose),
    )
    c.restore()
    const nameWidth = right - left - width - 6
    text(c, name, left, center - (label || plan ? 8 : 0), 24, color, 'left', nameWidth)
    if (label) text(c, label, left, center + 13, 15, statusInk, 'left', nameWidth)
    else if (plan) actionSymbol(c, plan.command.kind, left + 1, center + 6, color)
    text(c, 'HP', right - width + 20, center - 8, 14, color, 'right')
    text(c, life, right, center - 9, 18, hp, 'right', width - 27)
  }
  const length = (v: number) => Math.round((width * v) / hero.maxHp)
  const barY = center + (compact ? 15 : 4)
  const height = compact ? 6 : 10
  c.fillStyle = '#772348'
  c.fillRect(right - width, barY, width, height)
  c.fillStyle = hit ? '#fffff5' : '#ff9158'
  c.fillRect(right - width, barY, length(shown(s.heroes[i], time)), height)
  c.fillStyle = color
  c.fillRect(right - width, barY, length(hero.hp), height)
  if (marked) {
    const caption = b.i18n.t('ui.aim')
    c.fillStyle = '#000'
    c.fillRect(right - 71, y - 17, 76, 20)
    text(c, caption, right, y - 8, 16, Math.sin(time * 11) > 0 ? '#ff5c62' : '#fff', 'right', 68)
  }
}
