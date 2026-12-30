import type { Encounter } from '../../engine/index.ts'
import type { Skin } from '../battle.ts'
import { actionSymbol } from '../commands.ts'
import { shown, type Motion } from '../effects/motion.ts'
import { text, type Ink } from '../paint.ts'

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
