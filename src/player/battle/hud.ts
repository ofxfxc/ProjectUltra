import { visualEffects } from '../visuals.ts'
import { layers } from '../layers.ts'
import { memberInk } from './colors.ts'
import { partyBand, type Encounter } from '../../engine/index.ts'
import type { Skin } from '../battle.ts'
import { actionSymbol } from '../commands.ts'
import { shown, type Motion } from '../effects/motion.ts'
import type { BattleView } from '../layers.ts'
import { label, limit } from '../typography.ts'
import { styles } from '../styles.ts'
import {
  partyCardLayout,
  type PartyCardBand,
  type PartyCardView,
  type PartyCardContext,
} from './cards.ts'
import { paintPartyLife } from './life.ts'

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

function title(v: PartyCardView) {
  const { c, battle: b, time, style: s, pose, plan, title: r, compact, color } = v
  const { statuses, hp, down } = pose
  const tick = Math.floor(Math.max(0, time) / Math.max(0.1, s.seconds ?? 2))
  // 窄面板两行固定分配给姓名和生命。效果与姓名轮换，生命行绝不消失。
  const show = !compact || tick % 2 === 1
  const i = s.status === 'first' ? 0 : Math.floor(tick / (compact ? 2 : 1))
  const status =
    statuses.length && show && s.status !== 'hidden' ? statuses[i % statuses.length] : undefined
  const note =
    !hp && show
      ? b.i18n.t('ui.down') + (down ? ' ' + down : '')
      : status
        ? b.i18n.resolve(status.name) + ' ' + (status.shield || (status.sustain ? '∞' : status.turns))
        : ''
  const tint = status?.harmful || !hp ? '#ff8577' : '#96fffe'
  const nameSize = limit(s.nameSize, compact ? 18 : 24, 12, compact ? 18 : 26)
  const statusSize = limit(s.statusSize, 15, 11, compact ? 17 : 18)
  const mid = r.y + Math.floor(r.h / 2)
  if (compact) {
    if (note) label(c, note, r.x, mid, r.w, statusSize, tint, s.font)
    else {
      label(c, v.name, r.x, mid, r.w - (plan ? 19 : 0), nameSize, color, s.font)
      if (plan) actionSymbol(c, plan, r.x + r.w - 14, mid - 6, color)
    }
    return
  }
  const split = !!(note || plan)
  label(
    c,
    v.name,
    r.x,
    mid - (split ? 9 : 0),
    r.w,
    split ? Math.min(21, nameSize) : nameSize,
    color,
    s.font,
  )
  if (note) label(c, note, r.x, mid + 12, r.w, statusSize, tint, s.font)
  else if (plan) actionSymbol(c, plan, r.x + 1, mid + 5, color)
}

/** @brief 标准队员卡。头像、状态文字和生命区各自占位，替换生命画笔不改变行动输入或选敌。 */
export function paintPartyCard(v: PartyCardView) {
  const {
    c,
    battle: b,
    style: s,
    panel: { x, y, w, h },
    active,
    hit,
    color,
    portrait,
  } = v
  c.fillStyle = hit ? '#360617' : (s.background ?? '#000')
  c.fillRect(x, y, w, h)
  c.fillStyle = active || hit ? color : '#554060'
  c.fillRect(x, y, w, 3)
  if (active) {
    c.fillRect(x, y, 3, h)
    c.fillRect(x + w - 3, y, 3, h)
  }
  if (portrait) v.drawPortrait(portrait)
  title(v)
  layers.life.draw(b.events, v, () => paintPartyLife(v))
  if (v.marked) {
    const right = x + w - 10
    c.fillStyle = s.background ?? '#000'
    c.fillRect(right - 71, y - 17, 76, 20)
    label(
      c,
      b.i18n.t('ui.aim'),
      right,
      y - 8,
      68,
      16,
      visualEffects(b.events, 'interface').reduceFlashes || Math.sin(v.time * 11) > 0
        ? '#ff5c62'
        : '#fff',
      s.font,
      'right',
    )
  }
}

/** @internal 收集当前可见队员的表现值。每帧按身份重新求样式，撤销、翻页和换人无需维护额外缓存。 */
export function drawPartyCard(view: BattleView, s: Motion, skin: Skin, band: PartyCardBand) {
  const { battle: b, c, time } = view
  const i = band.index
  const hero = b.combat.party[i]
  const pose = s.pose.heroes[i]
  const active = i === s.actor
  const target = b.stage === 'target' ? b.options[b.cursor] : undefined
  const marked =
    (target?.side === 'party' && target.id === i) ||
    b.intents.some((a) => a.wave !== undefined && (a.target === 'all' || a.target === i))
  const hit = b.injuredParty.includes(i) && b.flash > 0
  const context: PartyCardContext = {
    ...view,
    ...band,
    unit: hero.id ?? String(i),
    name: b.i18n.resolve(hero.name),
    active,
    picking: active && b.stage === 'command',
    marked,
    hit,
    plan: b.combat.plans.find((p) => p.actor === i || p.helpers.includes(i))?.command.kind,
    accent: memberInk(skin, i) ?? '#fff',
    pose,
    maxHp: hero.maxHp,
    shield: pose.statuses.reduce((n, e) => n + (e.shield ?? 0), 0),
    trail: shown(s.heroes[i], time),
  }
  const style = styles.card.resolve(b.events, skin.cards ?? {}, context)
  const color = hit ? '#ff5e73' : !pose.hp ? '#a387b2' : (style.color ?? context.accent)
  const card: PartyCardView = {
    ...context,
    style,
    color,
    ...partyCardLayout(context, style),
    drawPortrait(area) {
      c.save()
      try {
        c.beginPath()
        c.rect(area.x, area.y, area.w, area.h)
        c.clip()
        if (!pose.hp) c.globalAlpha *= 0.55
        const face = hit ? 'hit' : 'idle'
        const x = area.x + Math.round(area.w / 2),
          y = area.y + area.h + 22
        layers.sprite.draw(b.events, { ...view, place: 'card', index: i, x, y, pose: face }, () =>
          skin.drawParty(c, i, x, y, time, face),
        )
      } finally {
        c.restore()
      }
    },
  }
  layers.card.draw(b.events, card, () => paintPartyCard(card))
}
